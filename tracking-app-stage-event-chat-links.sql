-- Apply only to tracking-app-dev after the event, chat, and linked-team migrations.
BEGIN;

ALTER TABLE public.events ADD COLUMN IF NOT EXISTS canceled_at timestamptz;

CREATE TABLE IF NOT EXISTS gowitness_internal.event_chats (
  chat_id text PRIMARY KEY REFERENCES public.chat_logs(id) ON DELETE CASCADE,
  event_id text NOT NULL REFERENCES public.events(id) ON DELETE CASCADE
);
ALTER TABLE gowitness_internal.event_chats ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON gowitness_internal.event_chats FROM PUBLIC, anon, authenticated;
CREATE INDEX IF NOT EXISTS event_chats_event_idx ON gowitness_internal.event_chats (event_id);

CREATE OR REPLACE FUNCTION public.gowitness_cancel_event(p_event_id text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('gowitness-event:' || p_event_id, 0));
  UPDATE public.events e
  SET status = 'Canceled', canceled_at = coalesce(e.canceled_at, now()), updated_at = now()
  WHERE auth.uid() IS NOT NULL AND e.id = p_event_id AND public.is_group_leader(e.group_id);
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Event cancellation denied' USING ERRCODE = '42501';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.gowitness_write_event_chat(details jsonb, p_event_id text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  target_chat text := details->>'id';
  actor_team text := public.current_profile_group_id();
  prior_event text;
  saved jsonb;
BEGIN
  IF auth.uid() IS NULL OR public.current_profile_id() IS NULL THEN
    RAISE EXCEPTION 'Sign in required' USING ERRCODE = '42501';
  END IF;
  -- Keep the chat write, event link, and save receipt in the same transaction.
  PERFORM pg_advisory_xact_lock(hashtextextended('gowitness-event-chat:' || target_chat, 0));
  IF NOT (details ? 'version') AND EXISTS (SELECT 1 FROM gowitness_internal.chat_saves WHERE chat_id = target_chat) THEN
    RETURN public.gowitness_write_chat(details);
  END IF;

  SELECT ec.event_id INTO prior_event FROM gowitness_internal.event_chats ec WHERE ec.chat_id = target_chat;
  IF p_event_id IS NOT NULL AND p_event_id IS DISTINCT FROM prior_event THEN
    PERFORM 1 FROM public.events e WHERE e.id = p_event_id
      AND lower(trim(e.status)) NOT IN ('canceled', 'cancelled')
      AND (e.group_id = actor_team OR EXISTS (
        SELECT 1 FROM public.event_teams t WHERE t.event_id = e.id AND t.team_id = actor_team
      ) OR public.is_super_admin())
      AND (left(details->>'occurred_at', 10)::date BETWEEN (e.event_datetime AT TIME ZONE e.event_timezone)::date
        AND coalesce(e.end_date, (e.event_datetime AT TIME ZONE e.event_timezone)::date))
    FOR SHARE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Event link unavailable for this team or date' USING ERRCODE = '42501';
    END IF;
  END IF;

  saved := public.gowitness_write_chat(details);
  IF (details ? 'version') OR saved->>'created' = 'true' THEN
    IF p_event_id IS NULL THEN
      DELETE FROM gowitness_internal.event_chats WHERE chat_id = target_chat;
    ELSE
      INSERT INTO gowitness_internal.event_chats (chat_id, event_id) VALUES (target_chat, p_event_id)
      ON CONFLICT (chat_id) DO UPDATE SET event_id = EXCLUDED.event_id;
    END IF;
  END IF;
  RETURN saved;
END;
$$;

-- Respect the same visibility rules as chat history. A chat has one event link,
-- so neither additional witnesses nor additional team links multiply its totals.
CREATE OR REPLACE FUNCTION public.gowitness_event_activity()
RETURNS TABLE (event_id text, chats bigint, hearers bigint, professions bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT ec.event_id, count(*), coalesce(sum(c.heard_gospel_count), 0), coalesce(sum(c.professed_count), 0)
  FROM gowitness_internal.event_chats ec
  JOIN public.chat_logs c ON c.id = ec.chat_id
  JOIN public.events e ON e.id = ec.event_id
  WHERE auth.uid() IS NOT NULL AND (
    public.is_super_admin() OR (
      (c.group_id = public.current_profile_group_id() OR public.gowitness_chat_in_my_team(c.id))
      AND (e.group_id = public.current_profile_group_id() OR EXISTS (
        SELECT 1 FROM public.event_teams t WHERE t.event_id = e.id AND t.team_id = public.current_profile_group_id()
      ))
    )
  )
  GROUP BY ec.event_id;
$$;

CREATE OR REPLACE FUNCTION public.gowitness_my_visible_event_links(p_chat_ids text[])
RETURNS TABLE (chat_id text, event_id text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT ec.chat_id, ec.event_id FROM gowitness_internal.event_chats ec
  JOIN public.chat_logs c ON c.id = ec.chat_id
  WHERE auth.uid() IS NOT NULL AND cardinality(p_chat_ids) <= 100 AND ec.chat_id = ANY(p_chat_ids)
    AND (public.is_super_admin() OR c.group_id = public.current_profile_group_id() OR public.gowitness_chat_in_my_team(c.id));
$$;

REVOKE ALL ON FUNCTION public.gowitness_cancel_event(text), public.gowitness_write_event_chat(jsonb,text),
  public.gowitness_event_activity(), public.gowitness_my_visible_event_links(text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gowitness_cancel_event(text), public.gowitness_write_event_chat(jsonb,text),
  public.gowitness_event_activity(), public.gowitness_my_visible_event_links(text[]) TO authenticated;

-- Preserve cancellation when a stale form is submitted.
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
  IF EXISTS (SELECT 1 FROM public.events WHERE id = target_event_id AND lower(trim(status)) IN ('canceled', 'cancelled')) THEN
    RAISE EXCEPTION 'This event has been canceled' USING ERRCODE = 'PT409';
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
  PERFORM pg_advisory_xact_lock(hashtextextended('gowitness-event:' || p_event_id, 0));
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

COMMIT;
