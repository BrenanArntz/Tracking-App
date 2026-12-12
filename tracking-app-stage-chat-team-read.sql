-- Apply only in tracking-app-dev. Keep legacy and linked-team reads additive.
BEGIN;

ALTER TABLE public.chat_logs ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.gowitness_chat_in_my_team(target_chat_id text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM gowitness_internal.chat_teams t
    WHERE t.chat_id = target_chat_id AND t.team_id = public.current_profile_group_id()
  );
$$;
REVOKE ALL ON FUNCTION public.gowitness_chat_in_my_team(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gowitness_chat_in_my_team(text) TO authenticated;

DROP POLICY IF EXISTS gowitness_chat_read_linked_team ON public.chat_logs;
CREATE POLICY gowitness_chat_read_linked_team ON public.chat_logs
  FOR SELECT TO authenticated
  USING (public.gowitness_chat_in_my_team(id));

CREATE OR REPLACE FUNCTION public.gowitness_chat_details(chat_ids text[])
RETURNS TABLE (id text, version timestamptz, team_ids text[])
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT c.id,
    CASE WHEN gowitness_internal.can_edit_chat(c, public.current_profile_id()) THEN c.updated_at END,
    ARRAY(SELECT t.team_id FROM gowitness_internal.chat_teams t WHERE t.chat_id = c.id)
  FROM public.chat_logs c
  WHERE auth.uid() IS NOT NULL AND cardinality(chat_ids) <= 100 AND c.id = ANY(chat_ids)
    AND (public.is_super_admin() OR c.group_id = public.current_profile_group_id()
      OR public.gowitness_chat_in_my_team(c.id)
      OR gowitness_internal.can_edit_chat(c, public.current_profile_id()));
$$;
REVOKE ALL ON FUNCTION public.gowitness_chat_details(text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gowitness_chat_details(text[]) TO authenticated;

COMMIT;
