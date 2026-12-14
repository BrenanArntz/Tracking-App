BEGIN;

CREATE SCHEMA IF NOT EXISTS gowitness_internal;
REVOKE ALL ON SCHEMA gowitness_internal FROM PUBLIC, anon, authenticated;

-- Older installs have a single profile group. The hosted project can also
-- attach a chat to other teams and give an account a role in each team.
CREATE OR REPLACE FUNCTION gowitness_internal.is_chat_team_manager(
  target public.chat_logs, actor text, actor_group text, actor_role text
)
RETURNS boolean
LANGUAGE plpgsql STABLE
SET search_path = ''
AS $$
DECLARE
  manages_chat boolean := false;
BEGIN
  IF target.group_id = actor_group AND actor_role IN ('owner', 'director', 'admin') THEN
    RETURN true;
  END IF;
  IF to_regclass('gowitness_internal.team_memberships') IS NOT NULL THEN
    EXECUTE 'SELECT EXISTS (
      SELECT 1 FROM gowitness_internal.team_memberships m
      WHERE m.account_id = $1 AND m.team_id = $2 AND m.role IN (''owner'', ''director'', ''admin'')
    )' INTO manages_chat USING actor, target.group_id;
    IF NOT manages_chat AND to_regclass('gowitness_internal.chat_teams') IS NOT NULL THEN
      EXECUTE 'SELECT EXISTS (
        SELECT 1 FROM gowitness_internal.chat_teams t
        JOIN gowitness_internal.team_memberships m ON m.team_id = t.team_id
        WHERE t.chat_id = $1 AND m.account_id = $2 AND m.role IN (''owner'', ''director'', ''admin'')
      )' INTO manages_chat USING target.id, actor;
    END IF;
  END IF;
  RETURN manages_chat;
END;
$$;

CREATE OR REPLACE FUNCTION gowitness_internal.chat_editor_actions(target public.chat_logs)
RETURNS TABLE (can_edit boolean, can_delete boolean)
LANGUAGE plpgsql STABLE
SET search_path = ''
AS $$
DECLARE
  actor text := public.current_profile_id();
  manager boolean;
  actor_role text;
  is_witness boolean;
BEGIN
  IF actor IS NULL OR target.id IS NULL THEN
    RETURN QUERY SELECT false, false;
    RETURN;
  END IF;

  actor_role := public.current_profile_role();
  manager := gowitness_internal.is_chat_team_manager(target, actor, public.current_profile_group_id(), actor_role);
  is_witness := actor = ANY(target.evangelists);
  IF NOT is_witness AND to_regclass('gowitness_internal.chat_witnesses') IS NOT NULL THEN
    EXECUTE 'SELECT EXISTS (
      SELECT 1 FROM gowitness_internal.chat_witnesses WHERE chat_id = $1 AND account_id = $2
    )' INTO is_witness USING target.id, actor;
  END IF;
  RETURN QUERY SELECT
    coalesce(target.author_id = actor, false) OR is_witness OR manager,
    coalesce(target.author_id = actor, false) OR manager OR coalesce(actor_role IN ('super_admin', 'super_owner'), false);
END;
$$;

CREATE OR REPLACE FUNCTION gowitness_internal.is_tracked_chat(target_id text)
RETURNS boolean
LANGUAGE plpgsql STABLE
SET search_path = ''
AS $$
DECLARE
  tracked boolean := false;
BEGIN
  IF to_regclass('gowitness_internal.chat_saves') IS NOT NULL THEN
    EXECUTE 'SELECT EXISTS (SELECT 1 FROM gowitness_internal.chat_saves WHERE chat_id = $1)'
      INTO tracked USING target_id;
  END IF;
  RETURN tracked;
END;
$$;

CREATE OR REPLACE FUNCTION public.gowitness_chat_editor_actions(p_chat_ids text[])
RETURNS TABLE (id text, can_edit boolean, can_delete boolean, version timestamptz, witnesses_locked boolean)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT chat.id, rights.can_edit, rights.can_delete, chat.updated_at, gowitness_internal.is_tracked_chat(chat.id)
  FROM public.chat_logs chat
  CROSS JOIN LATERAL gowitness_internal.chat_editor_actions(chat) rights
  WHERE auth.uid() IS NOT NULL AND cardinality(p_chat_ids) <= 100 AND chat.id = ANY(p_chat_ids)
    AND (rights.can_edit OR rights.can_delete);
$$;

CREATE OR REPLACE FUNCTION public.gowitness_delete_chat(p_chat_id text)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  DELETE FROM public.chat_logs chat
  WHERE auth.uid() IS NOT NULL AND chat.id = p_chat_id
    AND (SELECT rights.can_delete FROM gowitness_internal.chat_editor_actions(chat) rights);
  RETURN FOUND;
END;
$$;

-- Update the existing Tracker fields without accepting new authorship or team IDs.
CREATE OR REPLACE FUNCTION public.gowitness_update_tracker_chat(p_chat_id text, p_version timestamptz, p_changes jsonb)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  original public.chat_logs;
  changes public.chat_logs := jsonb_populate_record(NULL::public.chat_logs, p_changes);
  tracked boolean := false;
BEGIN
  SELECT chat.* INTO original FROM public.chat_logs chat WHERE chat.id = p_chat_id FOR UPDATE;
  IF auth.uid() IS NULL OR NOT (SELECT rights.can_edit FROM gowitness_internal.chat_editor_actions(original) rights) THEN
    RETURN false;
  END IF;
  IF original.updated_at IS DISTINCT FROM p_version THEN
    RAISE EXCEPTION 'This conversation changed. Reopen it to refresh the fields.' USING ERRCODE = 'PT409';
  END IF;
  IF changes.log_date IS NULL OR changes.progress IS NULL OR changes.progress NOT BETWEEN 0 AND 8
    OR changes.heard_gospel_count IS NULL OR changes.heard_gospel_count < 0
    OR changes.professed_count IS NULL OR changes.professed_count NOT BETWEEN 0 AND changes.heard_gospel_count
    OR length(coalesce(changes.person_name, '')) NOT BETWEEN 1 AND 200
    OR length(coalesce(changes.location, '')) > 200 OR length(coalesce(changes.church, '')) > 200
    OR length(coalesce(changes.notes, '')) > 4000 THEN
    RAISE EXCEPTION 'Invalid conversation details' USING ERRCODE = '22023';
  END IF;

  tracked := gowitness_internal.is_tracked_chat(p_chat_id);
  IF tracked THEN
    EXECUTE 'UPDATE gowitness_internal.chat_saves SET hearers = $1, professions = $2 WHERE chat_id = $3'
      USING changes.heard_gospel_count, changes.professed_count, p_chat_id;
  END IF;

  UPDATE public.chat_logs SET person_name = changes.person_name, log_date = changes.log_date,
    chat_time = changes.chat_time, chat_duration = changes.chat_duration, progress = changes.progress,
    heard_gospel_count = changes.heard_gospel_count, professed_count = changes.professed_count,
    location = changes.location, church = changes.church, notes = changes.notes, photo_url = changes.photo_url,
    evangelists = CASE WHEN tracked THEN original.evangelists ELSE coalesce(changes.evangelists, original.evangelists) END,
    updated_at = clock_timestamp()
  WHERE id = p_chat_id;
  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION gowitness_internal.is_chat_team_manager(public.chat_logs, text, text, text),
  gowitness_internal.chat_editor_actions(public.chat_logs), gowitness_internal.is_tracked_chat(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.gowitness_chat_editor_actions(text[]), public.gowitness_delete_chat(text),
  public.gowitness_update_tracker_chat(text, timestamptz, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gowitness_chat_editor_actions(text[]), public.gowitness_delete_chat(text),
  public.gowitness_update_tracker_chat(text, timestamptz, jsonb) TO authenticated;

COMMIT;
