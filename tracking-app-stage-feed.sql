-- Install only on tracking-app-dev.
BEGIN;

CREATE OR REPLACE FUNCTION public.gowitness_stage_chat_feed()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
  actor UUID := auth.uid();
  feed JSONB;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM gowitness_internal.stage_test_accounts AS account
    JOIN public.users AS profile ON profile.auth_user_id = actor::TEXT AND profile.group_id = account.team_id
    WHERE account.auth_user_id = actor
  ) AND NOT EXISTS (
    SELECT 1 FROM gowitness_internal.stage_test_witnesses AS w WHERE w.account_id = actor::TEXT
  ) AND NOT EXISTS (
    SELECT 1 FROM gowitness_internal.stage_test_team_admins AS a WHERE a.account_id = actor
  ) THEN
    RAISE EXCEPTION 'A designated staging test account is required' USING ERRCODE = '42501';
  END IF;

  -- Only return authorized staging-gateway saves.
  WITH recent_chats AS (
    SELECT c.id, c.group_id, c.author_id, c.person_name, c.log_date,
      c.evangelists, c.progress, c.notes, c.location, c.church, c.created_at, c.updated_at,
      receipt.hearers AS heard_gospel_count, receipt.professions AS professed_count
    FROM public.chat_logs AS c
    JOIN gowitness_internal.chat_saves AS receipt ON receipt.chat_id = c.id
    WHERE gowitness_internal.can_edit_stage_chat(c.id, actor)
    ORDER BY c.log_date DESC, c.created_at DESC, c.id DESC
    LIMIT 200
  )
  SELECT jsonb_build_object(
    'chats', coalesce((SELECT jsonb_agg(to_jsonb(c) ORDER BY c.log_date DESC, c.created_at DESC, c.id DESC)
      FROM recent_chats AS c), '[]'::JSONB),
    'users', coalesce((SELECT jsonb_agg(jsonb_build_object('auth_user_id', u.auth_user_id, 'full_name', u.full_name))
      FROM public.users AS u WHERE EXISTS (
        SELECT 1 FROM recent_chats AS c WHERE c.author_id = u.auth_user_id OR u.auth_user_id = ANY(c.evangelists)
      )), '[]'::JSONB),
    'teams', coalesce((SELECT jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name) ORDER BY g.name, g.id)
      FROM public.groups AS g WHERE EXISTS (
        SELECT 1 FROM gowitness_internal.stage_test_team_memberships AS m
        WHERE m.tester_id = actor AND m.team_id = g.id
      ) OR EXISTS (
        SELECT 1 FROM recent_chats AS c JOIN gowitness_internal.chat_teams AS t ON t.chat_id = c.id
        WHERE t.team_id = g.id
      )), '[]'::JSONB),
    'teamLinks', coalesce((SELECT jsonb_agg(jsonb_build_object('chatId', t.chat_id, 'teamId', t.team_id))
      FROM recent_chats AS c JOIN gowitness_internal.chat_teams AS t ON t.chat_id = c.id), '[]'::JSONB)
  ) INTO feed;

  RETURN feed;
END;
$$;

REVOKE ALL ON FUNCTION public.gowitness_stage_chat_feed() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gowitness_stage_chat_feed() TO authenticated;
COMMIT;
