BEGIN;

CREATE SCHEMA IF NOT EXISTS gowitness_internal;
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS end_date date,
  ADD COLUMN IF NOT EXISTS address text,
  ADD COLUMN IF NOT EXISTS instructions text,
  ADD COLUMN IF NOT EXISTS canceled_at timestamptz,
  ADD COLUMN IF NOT EXISTS organizer_name text,
  ADD COLUMN IF NOT EXISTS organizer_id text REFERENCES public.users(auth_user_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS audience_mode text NOT NULL DEFAULT 'legacy'
    CHECK (audience_mode IN ('legacy', 'teams', 'everyone'));

CREATE TABLE IF NOT EXISTS public.event_teams (
  event_id text REFERENCES public.events(id) ON DELETE CASCADE,
  team_id text REFERENCES public.groups(id) ON DELETE CASCADE,
  PRIMARY KEY (event_id, team_id)
);
ALTER TABLE public.event_teams ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.event_teams FROM PUBLIC, anon, authenticated;

-- Installations with linked teams use current memberships. The base schema
-- still represents a single membership on the account profile.
CREATE OR REPLACE FUNCTION gowitness_internal.event_memberships()
RETURNS TABLE (team_id text, team_role text, is_primary boolean)
LANGUAGE plpgsql STABLE SET search_path = '' AS $$
BEGIN
  IF to_regclass('gowitness_internal.team_memberships') IS NOT NULL THEN
    RETURN QUERY EXECUTE 'SELECT m.team_id, m.role, m.team_id = public.gowitness_primary_team_id()
      FROM gowitness_internal.team_memberships m WHERE m.account_id = $1'
      USING public.current_profile_id();
    RETURN QUERY EXECUTE 'SELECT u.group_id, u.role, true FROM public.users u
      WHERE u.auth_user_id = $1 AND u.group_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM gowitness_internal.team_memberships m
        WHERE m.account_id = u.auth_user_id AND m.team_id = u.group_id)'
      USING public.current_profile_id();
  ELSE
    RETURN QUERY SELECT u.group_id, u.role, true FROM public.users u
      WHERE u.auth_user_id = public.current_profile_id() AND u.group_id IS NOT NULL;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION gowitness_internal.can_broadcast_event(host_team text)
RETURNS boolean LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT coalesce(public.is_super_admin(), false) OR EXISTS (
    SELECT 1 FROM gowitness_internal.event_memberships() m WHERE m.team_id = host_team
      AND m.team_role IN ('owner', 'director', 'admin', 'super_admin'));
$$;

CREATE OR REPLACE FUNCTION gowitness_internal.can_manage_event(event public.events)
RETURNS boolean LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT gowitness_internal.can_broadcast_event(event.group_id) OR (
    event.organizer_id IS NOT DISTINCT FROM public.current_profile_id()
    AND EXISTS (SELECT 1 FROM gowitness_internal.event_memberships() m WHERE m.team_id = event.group_id));
$$;

CREATE OR REPLACE FUNCTION gowitness_internal.can_attend_event(event public.events)
RETURNS boolean LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT 1 FROM gowitness_internal.event_memberships() m
    WHERE m.team_id = event.group_id
      OR event.audience_mode = 'everyone'
      OR (event.audience_mode = 'legacy' AND m.team_id = event.group_id)
      OR EXISTS (SELECT 1 FROM public.event_teams t WHERE t.event_id = event.id AND t.team_id = m.team_id));
$$;

CREATE OR REPLACE FUNCTION public.gowitness_can_read_event(p_event_id text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (SELECT 1 FROM public.events e WHERE e.id = p_event_id
    AND (gowitness_internal.can_attend_event(e) OR gowitness_internal.can_manage_event(e)));
$$;

CREATE OR REPLACE FUNCTION public.gowitness_event_catalog()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  WITH memberships AS MATERIALIZED (SELECT * FROM gowitness_internal.event_memberships() WHERE auth.uid() IS NOT NULL),
  primary_team AS (SELECT m.team_id FROM memberships m WHERE m.is_primary LIMIT 1)
  SELECT jsonb_build_object(
    'audience_rules', true,
    'primary_team_id', (SELECT team_id FROM primary_team),
    'teams', coalesce((SELECT jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name,
      'is_member', m.team_id IS NOT NULL, 'can_broadcast', gowitness_internal.can_broadcast_event(g.id))
      ORDER BY g.name, g.id) FROM public.groups g LEFT JOIN memberships m ON m.team_id = g.id
      WHERE auth.uid() IS NOT NULL AND (m.team_id IS NOT NULL OR public.is_super_admin() OR EXISTS (
        SELECT 1 FROM memberships leader WHERE leader.team_role IN ('owner', 'director', 'admin', 'super_admin')))), '[]'),
    'events', coalesce((SELECT jsonb_agg((to_jsonb(e) - 'organizer_id') || jsonb_build_object(
      'organizer_team_name', g.name,
      'can_edit', gowitness_internal.can_manage_event(e),
      'can_rsvp', gowitness_internal.can_attend_event(e),
      'invited_teams', coalesce((SELECT jsonb_agg(jsonb_build_object('id', audience_team.id, 'name', audience_team.name)
        ORDER BY (audience_team.id = e.group_id) DESC, audience_team.name, audience_team.id)
        FROM (SELECT host.id, host.name FROM public.groups host WHERE host.id = e.group_id
          UNION SELECT invited.id, invited.name FROM public.event_teams t
            JOIN public.groups invited ON invited.id = t.team_id WHERE t.event_id = e.id) audience_team), '[]'),
      'team_ids', ARRAY(SELECT t.team_id FROM public.event_teams t WHERE t.event_id = e.id
        UNION SELECT e.group_id WHERE e.audience_mode = 'legacy'),
      'rsvps', coalesce((SELECT jsonb_agg(jsonb_build_object('response', r.response,
        'name', u.full_name, 'mine', r.user_id = public.current_profile_id()) ORDER BY u.full_name, r.id)
        FROM public.event_rsvps r JOIN public.users u ON u.auth_user_id = r.user_id WHERE r.event_id = e.id), '[]'))
      ORDER BY e.event_datetime, e.id)
      FROM public.events e JOIN public.groups g ON g.id = e.group_id WHERE auth.uid() IS NOT NULL AND (
        gowitness_internal.can_attend_event(e) OR gowitness_internal.can_manage_event(e))), '[]'));
$$;

CREATE OR REPLACE FUNCTION public.gowitness_save_event(p_event jsonb, p_teams text[])
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor public.users;
  event_id text := p_event->>'id';
  existing public.events;
  host_team text;
  audience text;
  may_broadcast boolean;
  starts timestamptz := (p_event->>'event_datetime')::timestamptz;
  tz text := p_event->>'event_timezone';
  ends date := (p_event->>'end_date')::date;
  event_location public.events.location%TYPE;
  title text := trim(p_event->>'title');
BEGIN
  SELECT u.* INTO actor FROM public.users u WHERE u.auth_user_id = public.current_profile_id() FOR UPDATE;
  IF auth.uid() IS NULL OR actor.auth_user_id IS NULL THEN
    RAISE EXCEPTION 'Sign in required' USING ERRCODE = '42501';
  END IF;
  IF event_id IS NULL OR length(event_id) NOT BETWEEN 1 AND 100
    OR title IS NULL OR length(title) NOT BETWEEN 1 AND 120
    OR starts IS NULL OR NOT isfinite(starts)
    OR (p_event->>'status') IS NULL OR p_event->>'status' NOT IN ('Confirmed', 'Tentative')
    OR NOT EXISTS (SELECT 1 FROM pg_catalog.pg_timezone_names WHERE name = tz)
    OR (ends IS NOT NULL AND (NOT isfinite(ends) OR ends < (starts AT TIME ZONE tz)::date))
    OR length(coalesce(p_event->>'location', '')) > 500
    OR length(coalesce(p_event->>'address', '')) > 500
    OR length(coalesce(p_event->>'description', '')) > 5000
    OR length(coalesce(p_event->>'instructions', '')) > 5000 THEN
    RAISE EXCEPTION 'Invalid event details' USING ERRCODE = '22023';
  END IF;

  -- Serialize edits, retries, and cancellation of the same event.
  PERFORM pg_advisory_xact_lock(hashtextextended('gowitness-event:' || event_id, 0));
  SELECT e.* INTO existing FROM public.events e WHERE e.id = event_id FOR UPDATE;
  host_team := coalesce(existing.group_id, p_event->>'group_id',
    (SELECT m.team_id FROM gowitness_internal.event_memberships() m WHERE m.is_primary LIMIT 1));
  may_broadcast := gowitness_internal.can_broadcast_event(host_team);
  IF existing.id IS NOT NULL THEN
    IF NOT gowitness_internal.can_manage_event(existing) OR lower(existing.status) LIKE 'cancel%' THEN
      RAISE EXCEPTION 'Event edit denied' USING ERRCODE = '42501';
    END IF;
  ELSIF host_team IS NULL OR NOT EXISTS (SELECT 1 FROM public.groups g WHERE g.id = host_team)
    OR NOT (may_broadcast OR EXISTS (SELECT 1 FROM gowitness_internal.event_memberships() m WHERE m.team_id = host_team)) THEN
    RAISE EXCEPTION 'Choose a team you belong to as the organizer' USING ERRCODE = '42501';
  ELSIF starts <= now() THEN
    RAISE EXCEPTION 'Choose a future date' USING ERRCODE = '22023';
  END IF;

  audience := coalesce(p_event->>'audience_mode', nullif(existing.audience_mode, 'legacy'), 'teams');
  IF audience NOT IN ('teams', 'everyone') OR (audience = 'everyone' AND NOT may_broadcast)
    OR (audience = 'teams' AND coalesce(cardinality(p_teams), 0) = 0)
    OR EXISTS (SELECT 1 FROM unnest(p_teams) AS invited(id) WHERE NOT EXISTS (
      SELECT 1 FROM public.groups g WHERE g.id = invited.id AND (may_broadcast OR EXISTS (
        SELECT 1 FROM gowitness_internal.event_memberships() m WHERE m.team_id = g.id)))) THEN
    RAISE EXCEPTION 'Event access denied for one or more teams' USING ERRCODE = '42501';
  END IF;

  SELECT incoming.location INTO event_location FROM jsonb_populate_record(NULL::public.events,
    jsonb_build_object('location', coalesce(p_event->>'location', ''))) AS incoming;
  INSERT INTO public.events (id, group_id, title, event_datetime, event_timezone, status, location,
    description, end_date, address, instructions, organizer_id, organizer_name, audience_mode)
  VALUES (event_id, host_team, title, starts, tz, p_event->>'status', event_location, p_event->>'description',
    ends, p_event->>'address', p_event->>'instructions', actor.auth_user_id, actor.full_name, audience)
  ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, event_datetime = EXCLUDED.event_datetime,
    event_timezone = EXCLUDED.event_timezone, status = EXCLUDED.status, location = EXCLUDED.location,
    description = EXCLUDED.description, end_date = EXCLUDED.end_date, address = EXCLUDED.address,
    instructions = EXCLUDED.instructions, audience_mode = EXCLUDED.audience_mode, updated_at = now();

  DELETE FROM public.event_teams t WHERE t.event_id = existing.id;
  INSERT INTO public.event_teams (event_id, team_id)
  SELECT DISTINCT event_id, invited.id FROM unnest(p_teams) AS invited(id) WHERE audience = 'teams';
END;
$$;

CREATE OR REPLACE FUNCTION public.gowitness_event_rsvp(p_event_id text, p_response text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor text := public.current_profile_id();
BEGIN
  IF p_response IS NULL OR p_response NOT IN ('going', 'maybe', 'not_going') THEN
    RAISE EXCEPTION 'Invalid RSVP' USING ERRCODE = '22023';
  END IF;
  PERFORM 1 FROM public.users u WHERE u.auth_user_id = actor FOR UPDATE;
  PERFORM pg_advisory_xact_lock(hashtextextended('gowitness-event:' || p_event_id, 0));
  IF auth.uid() IS NULL OR actor IS NULL OR NOT EXISTS (SELECT 1 FROM public.events e WHERE e.id = p_event_id
    AND lower(e.status) NOT LIKE 'cancel%' AND gowitness_internal.can_attend_event(e)) THEN
    RAISE EXCEPTION 'RSVP access denied' USING ERRCODE = '42501';
  END IF;
  INSERT INTO public.event_rsvps (id, event_id, user_id, response)
  VALUES (gen_random_uuid()::text, p_event_id, actor, p_response)
  ON CONFLICT (event_id, user_id) DO UPDATE SET response = EXCLUDED.response;
END;
$$;

CREATE OR REPLACE FUNCTION public.gowitness_cancel_event(p_event_id text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM 1 FROM public.users u WHERE u.auth_user_id = public.current_profile_id() FOR UPDATE;
  PERFORM pg_advisory_xact_lock(hashtextextended('gowitness-event:' || p_event_id, 0));
  UPDATE public.events e SET status = CASE WHEN e.status = 'Tentative' THEN 'Canceled (Tentative)'
      WHEN lower(e.status) LIKE 'cancel%' THEN e.status ELSE 'Canceled' END,
    canceled_at = coalesce(e.canceled_at, now()), updated_at = now()
  WHERE auth.uid() IS NOT NULL AND e.id = p_event_id AND gowitness_internal.can_manage_event(e);
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Event cancellation denied' USING ERRCODE = '42501';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.gowitness_restore_event(p_event_id text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT coalesce(public.is_super_admin(), false) THEN
    RAISE EXCEPTION 'Event restoration denied' USING ERRCODE = '42501';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('gowitness-event:' || p_event_id, 0));
  UPDATE public.events e SET status = CASE WHEN e.status = 'Canceled (Tentative)' THEN 'Tentative' ELSE 'Confirmed' END,
    canceled_at = NULL, updated_at = now()
  WHERE e.id = p_event_id AND lower(e.status) LIKE 'cancel%'
    AND (((coalesce(e.end_date, (e.event_datetime AT TIME ZONE e.event_timezone)::date) + 29)::timestamp
      AT TIME ZONE e.event_timezone) > now());
  IF NOT FOUND THEN
    RAISE EXCEPTION 'This event is no longer available to restore' USING ERRCODE = '22023';
  END IF;
END;
$$;

-- Keep owner recovery on the existing direct path. All other event and RSVP
-- writes use the same audience checks as the app's catalog.
DROP POLICY IF EXISTS events_select_for_group ON public.events;
CREATE POLICY events_select_for_group ON public.events FOR SELECT TO authenticated
  USING (public.gowitness_can_read_event(id));
DROP POLICY IF EXISTS events_insert_for_leader ON public.events;
DROP POLICY IF EXISTS events_update_for_leader ON public.events;
CREATE POLICY events_update_for_leader ON public.events FOR UPDATE TO authenticated
  USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
DROP POLICY IF EXISTS events_delete_for_leader ON public.events;
CREATE POLICY events_delete_for_leader ON public.events FOR DELETE TO authenticated USING (public.is_super_admin());
DROP POLICY IF EXISTS event_rsvps_select_for_group ON public.event_rsvps;
CREATE POLICY event_rsvps_select_for_group ON public.event_rsvps FOR SELECT TO authenticated
  USING (public.gowitness_can_read_event(event_id));
DROP POLICY IF EXISTS event_rsvps_insert_for_member ON public.event_rsvps;
DROP POLICY IF EXISTS event_rsvps_update_for_member ON public.event_rsvps;
DROP POLICY IF EXISTS event_rsvps_delete_for_member ON public.event_rsvps;

-- The base profile policies must honor the same role boundaries, since legacy
-- installations read membership and level from the profile itself.
DROP POLICY IF EXISTS users_insert_for_leader ON public.users;
CREATE POLICY users_insert_for_leader ON public.users FOR INSERT TO authenticated WITH CHECK (
  public.is_super_admin() OR (group_id = public.current_profile_group_id() AND (
    (public.current_profile_role() = 'director' AND role IN ('member', 'admin'))
    OR (public.current_profile_role() = 'admin' AND role = 'member'))));
DROP POLICY IF EXISTS users_update_for_owner_or_leader ON public.users;
CREATE POLICY users_update_for_owner_or_leader ON public.users FOR UPDATE TO authenticated
  USING (auth_user_id = public.current_profile_id() OR public.is_super_admin()
    OR (group_id = public.current_profile_group_id() AND (
      (public.current_profile_role() = 'director' AND role IN ('member', 'admin'))
      OR (public.current_profile_role() = 'admin' AND role = 'member'))))
  WITH CHECK (public.is_super_admin() OR (
    auth_user_id = public.current_profile_id() AND role = public.current_profile_role()
    AND group_id IS NOT DISTINCT FROM public.current_profile_group_id())
    OR (group_id = public.current_profile_group_id() AND (
      (public.current_profile_role() = 'director' AND role IN ('member', 'admin'))
      OR (public.current_profile_role() = 'admin' AND role = 'member'))));
DROP POLICY IF EXISTS users_delete_for_leader ON public.users;
CREATE POLICY users_delete_for_leader ON public.users FOR DELETE TO authenticated USING (
  public.is_super_admin() OR (group_id = public.current_profile_group_id() AND (
    (public.current_profile_role() = 'director' AND role IN ('member', 'admin'))
    OR (public.current_profile_role() = 'admin' AND role = 'member'))));

REVOKE ALL ON FUNCTION gowitness_internal.event_memberships(), gowitness_internal.can_broadcast_event(text),
  gowitness_internal.can_manage_event(public.events), gowitness_internal.can_attend_event(public.events)
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.gowitness_can_read_event(text), public.gowitness_event_catalog(),
  public.gowitness_save_event(jsonb, text[]), public.gowitness_event_rsvp(text, text),
  public.gowitness_cancel_event(text), public.gowitness_restore_event(text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gowitness_can_read_event(text), public.gowitness_event_catalog(),
  public.gowitness_save_event(jsonb, text[]), public.gowitness_event_rsvp(text, text),
  public.gowitness_cancel_event(text), public.gowitness_restore_event(text)
  TO authenticated;

COMMIT;
