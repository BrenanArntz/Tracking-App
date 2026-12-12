-- Apply after tracking-app-stage-primary-teams.sql, only in tracking-app-dev.
BEGIN;

-- Existing rows stay scoped to their teams. Only later inserts default to app-wide.
ALTER TABLE public.chat_logs ADD COLUMN IF NOT EXISTS gowitness_appwide boolean NOT NULL DEFAULT false;
ALTER TABLE public.chat_logs ALTER COLUMN gowitness_appwide SET DEFAULT true;
ALTER TABLE public.chat_logs ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.gowitness_chat_in_my_team(target_chat_id text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM gowitness_internal.chat_teams t
    JOIN gowitness_internal.team_memberships m ON m.team_id = t.team_id
    WHERE t.chat_id = target_chat_id AND m.account_id = public.current_profile_id()
  );
$$;

DROP POLICY IF EXISTS gowitness_chat_read_all_new ON public.chat_logs;
CREATE POLICY gowitness_chat_read_all_new ON public.chat_logs FOR SELECT TO authenticated USING (
  auth.uid() IS NOT NULL AND public.current_profile_id() IS NOT NULL
  AND (gowitness_appwide OR public.gowitness_my_team_role(group_id) IS NOT NULL)
);

CREATE OR REPLACE FUNCTION public.gowitness_can_read_feed_chat(p_chat_id text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT auth.uid() IS NOT NULL AND public.current_profile_id() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.chat_logs c WHERE c.id = p_chat_id AND (
      c.gowitness_appwide OR public.is_super_admin() OR c.group_id = public.current_profile_group_id()
      OR public.gowitness_my_team_role(c.group_id) IS NOT NULL OR public.gowitness_chat_in_my_team(c.id)
    )
  );
$$;

CREATE OR REPLACE FUNCTION public.gowitness_feed_chat_people(p_chat_ids text[])
RETURNS TABLE (auth_user_id text, full_name text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT DISTINCT u.auth_user_id, u.full_name FROM public.chat_logs c
  JOIN public.users u ON u.auth_user_id = c.author_id OR u.auth_user_id = ANY(c.evangelists)
  WHERE cardinality(p_chat_ids) <= 100 AND c.id = ANY(p_chat_ids) AND public.gowitness_can_read_feed_chat(c.id);
$$;

CREATE OR REPLACE FUNCTION gowitness_internal.can_edit_chat(row_data public.chat_logs, actor text)
RETURNS boolean LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT actor IS NOT NULL AND (
    row_data.author_id = actor OR actor = ANY(row_data.evangelists)
    OR public.gowitness_my_team_role(row_data.group_id) IN ('admin','director')
    OR EXISTS (
      SELECT 1 FROM gowitness_internal.chat_teams t WHERE t.chat_id = row_data.id
        AND public.gowitness_my_team_role(t.team_id) IN ('admin','director')
    )
  );
$$;

CREATE OR REPLACE FUNCTION public.gowitness_chat_details(chat_ids text[])
RETURNS TABLE (id text, version timestamptz, team_ids text[])
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT c.id,
    CASE WHEN gowitness_internal.can_edit_chat(c, public.current_profile_id()) THEN c.updated_at END,
    ARRAY(SELECT t.team_id FROM gowitness_internal.chat_teams t WHERE t.chat_id = c.id)
  FROM public.chat_logs c
  WHERE cardinality(chat_ids) <= 100 AND c.id = ANY(chat_ids) AND public.gowitness_can_read_feed_chat(c.id);
$$;

CREATE OR REPLACE FUNCTION public.gowitness_write_chat(details jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor text := public.current_profile_id();
  home_team text := public.gowitness_primary_team_id();
  target_id text := details->>'id';
  record_date date;
  progress_value integer;
  heard integer;
  professed integer;
  existing public.chat_logs;
  saved record;
  witnesses text[];
  selected_witnesses jsonb := coalesce(details->'witness_ids', '[]');
BEGIN
  IF auth.uid() IS NULL OR actor IS NULL THEN
    RAISE EXCEPTION 'Sign in required' USING ERRCODE = '42501';
  END IF;
  IF target_id IS NULL OR length(target_id) NOT BETWEEN 1 AND 100
    OR coalesce(details->>'occurred_at','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}(T[0-9]{2}:[0-9]{2})?$'
    OR coalesce(details->>'outcome','') !~ '^[0-8]$'
    OR length(coalesce(details->>'person','')) > 200 OR length(coalesce(details->>'location','')) > 200
    OR length(coalesce(details->>'church','')) > 200 OR length(coalesce(details->>'notes','')) > 4000
    OR jsonb_typeof(selected_witnesses) <> 'array' THEN
    RAISE EXCEPTION 'Invalid chat details' USING ERRCODE = '22023';
  END IF;
  record_date := left(details->>'occurred_at',10)::date;
  progress_value := (details->>'outcome')::integer;
  heard := nullif(details->>'hearers','')::integer;
  professed := nullif(details->>'professions','')::integer;
  IF heard < 0 OR professed < 0 OR professed > heard THEN
    RAISE EXCEPTION 'Invalid conversation counts' USING ERRCODE = '22023';
  END IF;

  IF details ? 'version' THEN
    SELECT c.* INTO existing FROM public.chat_logs c WHERE c.id = target_id FOR UPDATE;
    IF NOT FOUND OR NOT coalesce(gowitness_internal.can_edit_chat(existing, actor), false) THEN
      RAISE EXCEPTION 'Chat edit denied' USING ERRCODE = '42501';
    END IF;
    IF existing.updated_at IS DISTINCT FROM (details->>'version')::timestamptz THEN
      RAISE EXCEPTION 'Chat changed. Refresh it before editing again.' USING ERRCODE = 'PT409';
    END IF;
    UPDATE public.chat_logs SET person_name = coalesce(details->>'person',''), log_date = record_date,
      progress = progress_value, notes = coalesce(details->>'notes',''), location = coalesce(details->>'location',''),
      church = coalesce(details->>'church',''), heard_gospel_count = coalesce(heard,0),
      professed_count = coalesce(professed,0), updated_at = clock_timestamp()
    WHERE id = target_id;
    UPDATE gowitness_internal.chat_saves SET hearers = heard, professions = professed WHERE chat_id = target_id;
    RETURN jsonb_build_object('chat_id', target_id);
  END IF;

  IF home_team IS NULL OR target_id !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' THEN
    RAISE EXCEPTION 'A team profile and valid chat ID are required' USING ERRCODE = '42501';
  END IF;
  IF jsonb_array_length(selected_witnesses) > 16 OR EXISTS (
    SELECT 1 FROM jsonb_array_elements_text(selected_witnesses) w(id)
    WHERE NOT EXISTS (SELECT 1 FROM public.users u WHERE u.auth_user_id = w.id AND
      (public.is_super_admin() OR EXISTS (
        SELECT 1 FROM gowitness_internal.team_memberships mine
        JOIN gowitness_internal.team_memberships theirs USING (team_id)
        WHERE mine.account_id = actor AND theirs.account_id = u.auth_user_id
      )))
  ) THEN
    RAISE EXCEPTION 'Invalid witness selection' USING ERRCODE = '42501';
  END IF;
  witnesses := ARRAY[actor] || ARRAY(SELECT DISTINCT w.id FROM jsonb_array_elements_text(selected_witnesses) w(id)
    WHERE w.id <> actor ORDER BY w.id);
  SELECT result.* INTO saved FROM gowitness_internal.save_chat(jsonb_build_object(
    'legacyChat', jsonb_build_object('id', target_id, 'author_id', actor, 'group_id', home_team,
      'person_name', coalesce(details->>'person',''), 'log_date', record_date, 'evangelists', witnesses,
      'progress', progress_value, 'heard_gospel_count', coalesce(heard,0), 'professed_count', coalesce(professed,0),
      'notes', coalesce(details->>'notes',''), 'location', coalesce(details->>'location',''), 'church', coalesce(details->>'church','')),
    'counts', jsonb_build_object('heard', heard, 'professed', professed),
    'witnessLinks', (SELECT jsonb_agg(jsonb_build_object('accountId', w.id)) FROM unnest(witnesses) w(id)),
    'teamLinks', (SELECT jsonb_agg(jsonb_build_object('teamId', groups.id)) FROM (
      SELECT home_team AS id UNION SELECT m.team_id FROM gowitness_internal.team_memberships m
      WHERE m.account_id = ANY(witnesses)
    ) groups)
  )) AS result;
  RETURN to_jsonb(saved);
END;
$$;

CREATE OR REPLACE FUNCTION public.gowitness_chat_reactions(p_chat_ids text[])
RETURNS TABLE (chat_id text, emoji text, name text, mine boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT r.chat_id, r.emoji, u.full_name, r.user_id = public.current_profile_id()
  FROM public.chat_reactions r
  JOIN public.users u ON u.auth_user_id = r.user_id
  JOIN public.chat_logs c ON c.id = r.chat_id
  WHERE auth.uid() IS NOT NULL AND public.current_profile_id() IS NOT NULL
    AND cardinality(p_chat_ids) <= 100 AND c.id = ANY(p_chat_ids)
    AND public.gowitness_can_read_feed_chat(c.id)
  ORDER BY r.chat_id, r.emoji, u.full_name, r.user_id;
$$;

CREATE OR REPLACE FUNCTION public.gowitness_set_chat_reaction(p_chat_id text, p_emoji text, p_active boolean)
RETURNS TABLE (chat_id text, emoji text, name text, mine boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor text := public.current_profile_id();
BEGIN
  IF auth.uid() IS NULL OR actor IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.chat_logs c WHERE c.id = p_chat_id
      AND public.gowitness_can_read_feed_chat(c.id)
      AND (p_active = false OR c.author_id IS DISTINCT FROM actor)
  ) THEN
    RAISE EXCEPTION 'Chat reaction access denied' USING ERRCODE = '42501';
  END IF;
  IF p_active IS NULL OR p_emoji IS NULL OR p_emoji NOT IN ('Heart','Fire','Prayer','Wow','Thumbs up','Raised hands') THEN
    RAISE EXCEPTION 'Invalid chat reaction' USING ERRCODE = '22023';
  END IF;
  IF p_active THEN
    INSERT INTO public.chat_reactions (chat_id, user_id, emoji)
    VALUES (p_chat_id, actor, p_emoji) ON CONFLICT ON CONSTRAINT chat_reactions_pkey DO NOTHING;
  ELSE
    DELETE FROM public.chat_reactions r WHERE r.chat_id = p_chat_id AND r.user_id = actor AND r.emoji = p_emoji;
  END IF;
  RETURN QUERY SELECT * FROM public.gowitness_chat_reactions(ARRAY[p_chat_id]);
END;
$$;

CREATE OR REPLACE FUNCTION public.gowitness_can_read_chat_photo(p_path text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM gowitness_internal.chat_photos p JOIN public.chat_logs c ON c.id = p.chat_id
    WHERE p.object_path = p_path AND public.gowitness_can_read_feed_chat(c.id)
  );
$$;

CREATE OR REPLACE FUNCTION public.gowitness_visible_chat_photos(p_chat_ids text[])
RETURNS TABLE (chat_id text, object_path text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT p.chat_id, p.object_path FROM gowitness_internal.chat_photos p
  JOIN public.chat_logs c ON c.id = p.chat_id
  WHERE auth.uid() IS NOT NULL AND cardinality(p_chat_ids) <= 100 AND p.chat_id = ANY(p_chat_ids)
    AND public.gowitness_can_read_feed_chat(c.id);
$$;

REVOKE ALL ON FUNCTION public.gowitness_can_read_feed_chat(text), public.gowitness_feed_chat_people(text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gowitness_can_read_feed_chat(text), public.gowitness_feed_chat_people(text[]) TO authenticated;
COMMIT;
