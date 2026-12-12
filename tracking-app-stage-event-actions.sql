-- Apply after tracking-app-stage-event-teams.sql in tracking-app-dev.
BEGIN;

ALTER TABLE public.events ADD COLUMN IF NOT EXISTS end_date date,
  ADD COLUMN IF NOT EXISTS address text,
  ADD COLUMN IF NOT EXISTS instructions text;

CREATE OR REPLACE FUNCTION public.gowitness_event_catalog()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object(
    'teams', COALESCE((SELECT jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name, 'is_home', g.id = public.current_profile_group_id()) ORDER BY g.name)
      FROM public.groups g WHERE auth.uid() IS NOT NULL AND public.is_group_leader(g.id)), '[]'),
    'events', COALESCE((SELECT jsonb_agg(to_jsonb(e) || jsonb_build_object(
      'can_edit', COALESCE(public.is_group_leader(e.group_id), false),
      'can_rsvp', e.group_id = public.current_profile_group_id() OR EXISTS (
        SELECT 1 FROM public.event_teams t WHERE t.event_id = e.id AND t.team_id = public.current_profile_group_id()),
      'team_ids', ARRAY(SELECT t.team_id FROM public.event_teams t WHERE t.event_id = e.id
        UNION SELECT e.group_id),
      'rsvps', COALESCE((SELECT jsonb_agg(jsonb_build_object('response', r.response,
        'name', u.full_name, 'mine', r.user_id = public.current_profile_id()))
        FROM public.event_rsvps r JOIN public.users u ON u.auth_user_id = r.user_id WHERE r.event_id = e.id), '[]'))
      ORDER BY e.event_datetime, e.id)
      FROM public.events e WHERE auth.uid() IS NOT NULL AND (
        public.is_super_admin() OR e.group_id = public.current_profile_group_id() OR EXISTS (
          SELECT 1 FROM public.event_teams t WHERE t.event_id = e.id AND t.team_id = public.current_profile_group_id()))), '[]'));
$$;

CREATE OR REPLACE FUNCTION public.gowitness_save_event(p_event jsonb, p_teams text[])
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  target_event_id text := p_event->>'id';
  original_group text;
  starts timestamptz := (p_event->>'event_datetime')::timestamptz;
  tz text := p_event->>'event_timezone';
  ends date := (p_event->>'end_date')::date;
  event_location public.events.location%TYPE;
  title text := trim(p_event->>'title');
BEGIN
  IF auth.uid() IS NULL OR public.current_profile_id() IS NULL THEN
    RAISE EXCEPTION 'Sign in required' USING ERRCODE = '42501';
  END IF;
  IF target_event_id IS NULL OR length(target_event_id) NOT BETWEEN 1 AND 100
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
  IF coalesce(cardinality(p_teams), 0) NOT BETWEEN 1 AND 50 OR EXISTS (
    SELECT 1 FROM unnest(p_teams) AS team(id)
    WHERE NOT EXISTS (SELECT 1 FROM public.groups g WHERE g.id = team.id AND public.is_group_leader(g.id))
  ) THEN
    RAISE EXCEPTION 'Event access denied for one or more teams' USING ERRCODE = '42501';
  END IF;

  -- Serialize retries and edits of the same event, including the first insert.
  PERFORM pg_advisory_xact_lock(hashtextextended('gowitness-event:' || target_event_id, 0));
  SELECT e.group_id INTO original_group FROM public.events e WHERE e.id = target_event_id FOR UPDATE;
  IF FOUND AND NOT coalesce(public.is_group_leader(original_group), false) THEN
    RAISE EXCEPTION 'Event edit denied' USING ERRCODE = '42501';
  END IF;
  IF original_group IS NULL AND starts <= now() THEN
    RAISE EXCEPTION 'Choose a future date' USING ERRCODE = '22023';
  END IF;

  SELECT incoming.location INTO event_location
  FROM jsonb_populate_record(NULL::public.events,
    jsonb_build_object('location', coalesce(p_event->>'location', ''))) AS incoming;
  INSERT INTO public.events (id, group_id, title, event_datetime, event_timezone, status, location,
    description, end_date, address, instructions)
  VALUES (target_event_id, coalesce(original_group, p_teams[1]), title, starts, tz, p_event->>'status',
    event_location, p_event->>'description', ends, p_event->>'address', p_event->>'instructions')
  ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, event_datetime = EXCLUDED.event_datetime,
    event_timezone = EXCLUDED.event_timezone, status = EXCLUDED.status, location = EXCLUDED.location,
    description = EXCLUDED.description, end_date = EXCLUDED.end_date, address = EXCLUDED.address,
    instructions = EXCLUDED.instructions, updated_at = now()
  WHERE public.is_group_leader(events.group_id);
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Event edit denied' USING ERRCODE = '42501';
  END IF;

  DELETE FROM public.event_teams t WHERE t.event_id = target_event_id
    AND t.team_id <> coalesce(original_group, p_teams[1]) AND t.team_id <> ALL(p_teams);
  INSERT INTO public.event_teams (event_id, team_id)
  SELECT target_event_id, team.id FROM unnest(p_teams || coalesce(original_group, p_teams[1])) AS team(id)
  ON CONFLICT ON CONSTRAINT event_teams_pkey DO NOTHING;
END;
$$;

CREATE OR REPLACE FUNCTION public.gowitness_event_rsvp(p_event_id text, p_response text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor text := public.current_profile_id();
  actor_team text := public.current_profile_group_id();
BEGIN
  IF auth.uid() IS NULL OR actor IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.events e WHERE e.id = p_event_id
      AND (e.group_id = actor_team OR EXISTS (
        SELECT 1 FROM public.event_teams t WHERE t.event_id = e.id AND t.team_id = actor_team))
      AND lower(trim(e.status)) NOT IN ('canceled', 'cancelled')
  ) THEN
    RAISE EXCEPTION 'RSVP access denied' USING ERRCODE = '42501';
  END IF;
  IF p_response IS NULL OR p_response NOT IN ('going', 'maybe', 'not_going') THEN
    RAISE EXCEPTION 'Invalid RSVP' USING ERRCODE = '22023';
  END IF;
  INSERT INTO public.event_rsvps (id, event_id, user_id, response)
  VALUES (gen_random_uuid()::text, p_event_id, actor, p_response)
  ON CONFLICT (event_id, user_id) DO UPDATE SET response = EXCLUDED.response;
END;
$$;

REVOKE ALL ON FUNCTION public.gowitness_event_catalog(), public.gowitness_save_event(jsonb, text[]),
  public.gowitness_event_rsvp(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gowitness_event_catalog(), public.gowitness_save_event(jsonb, text[]),
  public.gowitness_event_rsvp(text, text) TO authenticated;

COMMIT;
