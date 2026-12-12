-- Local integration draft. Apply only to a disposable PostgreSQL database.
BEGIN;

CREATE SCHEMA gowitness_internal;
REVOKE ALL ON SCHEMA gowitness_internal FROM PUBLIC;

CREATE TABLE gowitness_internal.chat_saves (
  chat_id TEXT PRIMARY KEY REFERENCES public.chat_logs(id) ON DELETE CASCADE
    DEFERRABLE INITIALLY DEFERRED,
  request_body JSONB NOT NULL,
  hearers INTEGER CHECK (hearers >= 0),
  professions INTEGER CHECK (professions >= 0),
  CHECK (professions <= hearers)
);

CREATE TABLE gowitness_internal.chat_witnesses (
  chat_id TEXT REFERENCES gowitness_internal.chat_saves(chat_id) ON DELETE CASCADE,
  account_id TEXT REFERENCES public.users(auth_user_id) ON DELETE CASCADE,
  PRIMARY KEY (chat_id, account_id)
);

CREATE TABLE gowitness_internal.chat_teams (
  chat_id TEXT REFERENCES gowitness_internal.chat_saves(chat_id) ON DELETE CASCADE,
  team_id TEXT REFERENCES public.groups(id) ON DELETE CASCADE,
  PRIMARY KEY (chat_id, team_id)
);

-- Only a trusted backend may call this function with a server-built plan.
-- The receipt reserves the chat ID. Any failure rolls it back with the chat
-- and its links. Membership changes do not alter an acknowledged snapshot.
CREATE FUNCTION gowitness_internal.save_chat(plan JSONB)
RETURNS TABLE (chat_id TEXT, created BOOLEAN)
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
DECLARE
  chat public.chat_logs;
  original_request JSONB;
  current_request JSONB;
  inserted_chat_id TEXT;
BEGIN
  chat := jsonb_populate_record(NULL::public.chat_logs, plan->'legacyChat');
  current_request := jsonb_build_object(
    'chat', (plan->'legacyChat') - 'group_id',
    'counts', plan->'counts'
  );
  INSERT INTO gowitness_internal.chat_saves AS receipt (chat_id, request_body, hearers, professions)
    VALUES (chat.id, current_request,
      (plan->'counts'->>'heard')::INTEGER, (plan->'counts'->>'professed')::INTEGER)
    ON CONFLICT ON CONSTRAINT chat_saves_pkey DO NOTHING
    RETURNING receipt.chat_id INTO inserted_chat_id;

  IF inserted_chat_id IS NULL THEN
    SELECT receipt.request_body INTO original_request
      FROM gowitness_internal.chat_saves AS receipt WHERE receipt.chat_id = chat.id;
    IF original_request IS DISTINCT FROM current_request THEN
      RAISE EXCEPTION 'Chat ID is already associated with a different save request'
        USING ERRCODE = '23505';
    END IF;
    RETURN QUERY SELECT chat.id, FALSE;
    RETURN;
  END IF;

  INSERT INTO public.chat_logs (
    id, author_id, group_id, person_name, log_date, evangelists, progress,
    heard_gospel_count, professed_count, notes, location, church
  ) VALUES (
    chat.id, chat.author_id, chat.group_id, chat.person_name, chat.log_date, chat.evangelists,
    chat.progress, chat.heard_gospel_count, chat.professed_count, chat.notes, chat.location, chat.church
  );
  INSERT INTO gowitness_internal.chat_witnesses (chat_id, account_id)
    SELECT DISTINCT chat.id, witness->>'accountId'
    FROM jsonb_array_elements(plan->'witnessLinks') AS items(witness);
  INSERT INTO gowitness_internal.chat_teams (chat_id, team_id)
    SELECT DISTINCT chat.id, team->>'teamId'
    FROM jsonb_array_elements(plan->'teamLinks') AS items(team);
  RETURN QUERY SELECT chat.id, TRUE;
END;
$$;

REVOKE ALL ON FUNCTION gowitness_internal.save_chat(JSONB) FROM PUBLIC;
COMMIT;
