-- Apply only to tracking-app-dev with approval for historical chat access.
BEGIN;
DO $$
BEGIN
  IF (
    SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relrowsecurity AND c.relname IN ('chat_logs', 'groups', 'users')
  ) <> 3 THEN
    RAISE EXCEPTION 'Staging history requires row security on chat_logs, groups and users';
  END IF;
END;
$$;
GRANT SELECT (id, group_id, author_id, person_name, log_date, evangelists, progress,
  heard_gospel_count, professed_count, notes, location, church, created_at)
  ON public.chat_logs TO authenticated;
GRANT SELECT (id, name) ON public.groups TO authenticated;
GRANT SELECT (auth_user_id, full_name) ON public.users TO authenticated;
COMMIT;
