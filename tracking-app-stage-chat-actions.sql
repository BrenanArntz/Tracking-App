-- Apply only in tracking-app-dev, after tracking-app-save.sql.
BEGIN;

CREATE OR REPLACE FUNCTION gowitness_internal.can_edit_chat(row_data public.chat_logs, actor text)
RETURNS boolean LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT actor IS NOT NULL AND (
    row_data.author_id = actor OR actor = ANY(row_data.evangelists)
    OR (public.current_profile_role() IN ('admin', 'director') AND (
      row_data.group_id = public.current_profile_group_id() OR EXISTS (
        SELECT 1 FROM gowitness_internal.chat_teams t
        WHERE t.chat_id = row_data.id AND t.team_id = public.current_profile_group_id()
      )
    ))
  );
$$;
REVOKE ALL ON FUNCTION gowitness_internal.can_edit_chat(public.chat_logs, text) FROM PUBLIC;

CREATE OR REPLACE FUNCTION public.gowitness_chat_profile()
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  SELECT jsonb_build_object('id', public.current_profile_id());
$$;

-- Only return edit tokens for rows the signed-in editor is authorized to change.
CREATE OR REPLACE FUNCTION public.gowitness_chat_details(chat_ids text[])
RETURNS TABLE (id text, version timestamptz, team_ids text[])
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT c.id,
    CASE WHEN gowitness_internal.can_edit_chat(c, public.current_profile_id()) THEN c.updated_at END,
    ARRAY(SELECT t.team_id FROM gowitness_internal.chat_teams t WHERE t.chat_id = c.id)
  FROM public.chat_logs c
  WHERE auth.uid() IS NOT NULL AND cardinality(chat_ids) <= 100 AND c.id = ANY(chat_ids)
    AND (public.is_super_admin() OR c.group_id = public.current_profile_group_id()
      OR gowitness_internal.can_edit_chat(c, public.current_profile_id()));
$$;

CREATE OR REPLACE FUNCTION public.gowitness_write_chat(details jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  actor text := public.current_profile_id();
  home_team text := public.current_profile_group_id();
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
      (u.group_id = home_team OR public.is_super_admin()))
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
      SELECT home_team AS id UNION SELECT u.group_id FROM public.users u
      WHERE u.auth_user_id = ANY(witnesses) AND u.group_id IS NOT NULL
    ) groups)
  )) AS result;
  RETURN to_jsonb(saved);
END;
$$;

REVOKE ALL ON FUNCTION public.gowitness_chat_profile(), public.gowitness_chat_details(text[]),
  public.gowitness_write_chat(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gowitness_chat_profile(), public.gowitness_chat_details(text[]),
  public.gowitness_write_chat(jsonb) TO authenticated;
COMMIT;
