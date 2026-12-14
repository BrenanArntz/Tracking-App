BEGIN;

-- Both the chat catalog and edit/delete RPCs use this authorization check.
CREATE OR REPLACE FUNCTION gowitness_internal.chat_editor_actions(target public.chat_logs)
RETURNS TABLE (can_edit boolean, can_delete boolean)
LANGUAGE plpgsql STABLE
SET search_path = ''
AS $$
DECLARE
  actor text := public.current_profile_id();
  actor_role text := public.current_profile_role();
  manager boolean;
  is_witness boolean;
BEGIN
  IF auth.uid() IS NULL OR actor IS NULL OR target.id IS NULL THEN
    RETURN QUERY SELECT false, false;
    RETURN;
  END IF;

  IF actor_role = 'super_admin' THEN
    RETURN QUERY SELECT true, true;
    RETURN;
  END IF;

  manager := gowitness_internal.is_chat_team_manager(target, actor, public.current_profile_group_id(), actor_role);
  is_witness := coalesce(actor = ANY(target.evangelists), false);
  IF NOT is_witness AND to_regclass('gowitness_internal.chat_witnesses') IS NOT NULL THEN
    EXECUTE 'SELECT EXISTS (
      SELECT 1 FROM gowitness_internal.chat_witnesses WHERE chat_id = $1 AND account_id = $2
    )' INTO is_witness USING target.id, actor;
  END IF;
  RETURN QUERY SELECT
    coalesce(target.author_id = actor, false) OR is_witness OR manager,
    coalesce(target.author_id = actor, false) OR manager OR coalesce(actor_role = 'super_owner', false);
END;
$$;

COMMIT;
