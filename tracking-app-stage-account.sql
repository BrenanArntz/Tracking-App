-- Apply only to tracking-app-dev. Return only the signed-in user's profile and team.
BEGIN;
CREATE OR REPLACE FUNCTION public.gowitness_chat_profile()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object(
    'id', u.auth_user_id, 'name', u.full_name, 'created_at', u.created_at,
    'team', CASE WHEN g.id IS NOT NULL THEN jsonb_build_object(
      'id', g.id, 'name', g.name, 'role', u.role,
      'members', (SELECT count(*) FROM public.users member WHERE member.group_id = g.id)
    ) END
  )
  FROM public.users u
  LEFT JOIN public.groups g ON g.id = u.group_id
  WHERE auth.uid() IS NOT NULL AND u.auth_user_id = public.current_profile_id();
$$;
REVOKE ALL ON FUNCTION public.gowitness_chat_profile() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gowitness_chat_profile() TO authenticated;
COMMIT;
