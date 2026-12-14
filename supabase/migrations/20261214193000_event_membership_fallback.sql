BEGIN;

CREATE OR REPLACE FUNCTION gowitness_internal.event_memberships()
RETURNS TABLE (team_id text, team_role text, is_primary boolean)
LANGUAGE plpgsql
STABLE
SET search_path = ''
AS $$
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

NOTIFY pgrst, 'reload schema';

COMMIT;
