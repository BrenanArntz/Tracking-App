-- Install only on tracking-app-dev.
BEGIN;

CREATE TABLE IF NOT EXISTS gowitness_internal.stage_test_team_admins (
  tester_id UUID REFERENCES gowitness_internal.stage_test_accounts(auth_user_id) ON DELETE CASCADE,
  account_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  team_id TEXT REFERENCES public.groups(id),
  PRIMARY KEY (tester_id, account_id, team_id)
);
ALTER TABLE gowitness_internal.stage_test_team_admins ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION gowitness_internal.can_edit_stage_chat(target_id TEXT, editor UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE
SET search_path = pg_catalog
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.chat_logs AS c
    JOIN gowitness_internal.chat_saves AS receipt ON receipt.chat_id = c.id
    JOIN gowitness_internal.stage_test_accounts AS tester ON tester.auth_user_id::TEXT = c.author_id
    WHERE c.id = target_id AND (
      c.author_id = editor::TEXT OR EXISTS (
        SELECT 1 FROM gowitness_internal.chat_witnesses AS w
        WHERE w.chat_id = c.id AND w.account_id = editor::TEXT
      ) OR EXISTS (
        SELECT 1 FROM gowitness_internal.chat_teams AS link
        JOIN gowitness_internal.stage_test_team_admins AS admin ON admin.team_id = link.team_id
          AND admin.tester_id = tester.auth_user_id
        WHERE link.chat_id = c.id AND admin.account_id = editor
      )
    )
  );
$$;
REVOKE ALL ON FUNCTION gowitness_internal.can_edit_stage_chat(TEXT, UUID) FROM PUBLIC;

CREATE OR REPLACE FUNCTION public.gowitness_stage_edit_chat(chat JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
  target_id TEXT := chat->>'id';
  original_version TIMESTAMPTZ;
  saved_version TIMESTAMPTZ;
BEGIN
  IF NOT gowitness_internal.can_edit_stage_chat(target_id, auth.uid()) THEN
    RAISE EXCEPTION 'This account cannot edit that staging chat' USING ERRCODE = '42501';
  END IF;
  IF length(coalesce(chat->>'person', '')) > 200
    OR length(coalesce(chat->>'location', '')) > 200
    OR length(coalesce(chat->>'church', '')) > 200
    OR length(coalesce(chat->>'notes', '')) > 4000
    OR (chat - ARRAY['id','version','person','location','church','notes']) <> '{}'::JSONB THEN
    RAISE EXCEPTION 'Invalid staging chat details' USING ERRCODE = '22023';
  END IF;
  SELECT c.updated_at INTO original_version FROM public.chat_logs AS c WHERE c.id = target_id FOR UPDATE;
  IF NOT FOUND OR NOT gowitness_internal.can_edit_stage_chat(target_id, auth.uid()) THEN
    RAISE EXCEPTION 'This account cannot edit that staging chat' USING ERRCODE = '42501';
  END IF;
  IF original_version IS DISTINCT FROM (chat->>'version')::TIMESTAMPTZ THEN
    RAISE EXCEPTION 'The chat changed. Refresh it before editing again.' USING ERRCODE = '40001';
  END IF;

  UPDATE public.chat_logs AS c SET
    person_name = coalesce(chat->>'person', ''),
    location = coalesce(chat->>'location', ''),
    church = coalesce(chat->>'church', ''),
    notes = coalesce(chat->>'notes', ''),
    updated_at = clock_timestamp()
  WHERE c.id = target_id
  RETURNING c.updated_at INTO saved_version;

  RETURN jsonb_build_object('chat_id', target_id, 'version', saved_version);
END;
$$;
REVOKE ALL ON FUNCTION public.gowitness_stage_edit_chat(JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gowitness_stage_edit_chat(JSONB) TO authenticated;
COMMIT;
