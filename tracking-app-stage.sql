-- Install only on tracking-app-dev. Provision a fictional account separately.
BEGIN;

CREATE TABLE IF NOT EXISTS gowitness_internal.stage_test_accounts (
  auth_user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  team_id TEXT NOT NULL REFERENCES public.groups(id)
);
ALTER TABLE gowitness_internal.stage_test_accounts ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS gowitness_internal.stage_test_witnesses (
  tester_id UUID REFERENCES gowitness_internal.stage_test_accounts(auth_user_id) ON DELETE CASCADE,
  witness_key TEXT,
  account_id TEXT NOT NULL REFERENCES public.users(auth_user_id),
  PRIMARY KEY (tester_id, witness_key)
);
ALTER TABLE gowitness_internal.stage_test_witnesses ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS gowitness_internal.stage_test_team_memberships (
  tester_id UUID REFERENCES gowitness_internal.stage_test_accounts(auth_user_id) ON DELETE CASCADE,
  account_id TEXT REFERENCES public.users(auth_user_id),
  team_id TEXT REFERENCES public.groups(id),
  PRIMARY KEY (tester_id, account_id, team_id)
);
ALTER TABLE gowitness_internal.stage_test_team_memberships ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.gowitness_stage_save_chat(chat JSONB)
RETURNS TABLE (chat_id TEXT, created BOOLEAN)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
  actor UUID := auth.uid();
  test_team TEXT;
  id TEXT := chat->>'id';
  occurred DATE;
  outcome INTEGER;
  hearers INTEGER;
  professions INTEGER;
  requested_witnesses JSONB := coalesce(chat->'witnessKeys', '[]'::JSONB);
  witness_ids TEXT[];
  team_ids TEXT[];
BEGIN
  SELECT account.team_id INTO test_team
  FROM gowitness_internal.stage_test_accounts AS account
  JOIN public.users AS profile ON profile.auth_user_id = account.auth_user_id::TEXT
    AND profile.group_id = account.team_id
  WHERE account.auth_user_id = actor;
  IF test_team IS NULL THEN
    RAISE EXCEPTION 'A designated staging test account is required' USING ERRCODE = '42501';
  END IF;

  IF id IS NULL OR id !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
    OR coalesce(chat->>'occurredAt', '') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}$'
    OR coalesce(chat->>'outcome', '') !~ '^[0-8]$'
    OR length(coalesce(chat->>'person', '')) > 200
    OR length(coalesce(chat->>'location', '')) > 200
    OR length(coalesce(chat->>'church', '')) > 200
    OR length(coalesce(chat->>'notes', '')) > 4000 THEN
    RAISE EXCEPTION 'Invalid staging chat' USING ERRCODE = '22023';
  END IF;
  occurred := left(chat->>'occurredAt', 10)::DATE;
  outcome := (chat->>'outcome')::INTEGER;
  hearers := nullif(chat->>'hearers', '')::INTEGER;
  professions := nullif(chat->>'professions', '')::INTEGER;

  IF jsonb_typeof(requested_witnesses) <> 'array' THEN
    RAISE EXCEPTION 'Staging witness keys must be an array' USING ERRCODE = '22023';
  END IF;
  IF jsonb_array_length(requested_witnesses) > 16 OR EXISTS (
    SELECT 1 FROM jsonb_array_elements(requested_witnesses) AS requested(key)
    LEFT JOIN gowitness_internal.stage_test_witnesses AS witness
      ON witness.tester_id = actor AND witness.witness_key = requested.key #>> '{}'
    WHERE jsonb_typeof(requested.key) <> 'string' OR witness.account_id IS NULL
  ) THEN
    RAISE EXCEPTION 'Use designated fictional staging witnesses' USING ERRCODE = '22023';
  END IF;

  SELECT ARRAY[actor::TEXT] || ARRAY(
    SELECT DISTINCT witness.account_id
    FROM jsonb_array_elements_text(requested_witnesses) AS requested(key)
    JOIN gowitness_internal.stage_test_witnesses AS witness
      ON witness.tester_id = actor AND witness.witness_key = requested.key
    WHERE witness.account_id <> actor::TEXT
    ORDER BY witness.account_id
  ) INTO witness_ids;

  SELECT ARRAY(
    SELECT test_team
    UNION
    SELECT membership.team_id FROM gowitness_internal.stage_test_team_memberships AS membership
    WHERE membership.tester_id = actor AND membership.account_id = ANY(witness_ids)
    ORDER BY 1
  ) INTO team_ids;

  RETURN QUERY SELECT result.chat_id, result.created FROM gowitness_internal.save_chat(
    jsonb_build_object(
      'legacyChat', jsonb_build_object(
        'id', id, 'author_id', actor, 'group_id', test_team,
        'person_name', coalesce(chat->>'person', ''), 'log_date', occurred,
        'evangelists', to_jsonb(witness_ids), 'progress', outcome,
        'heard_gospel_count', coalesce(hearers, 0), 'professed_count', coalesce(professions, 0),
        'notes', coalesce(chat->>'notes', ''), 'location', coalesce(chat->>'location', ''),
        'church', coalesce(chat->>'church', '')
      ),
      'counts', jsonb_build_object('heard', hearers, 'professed', professions),
      'witnessLinks', (SELECT jsonb_agg(jsonb_build_object('accountId', witness_id)) FROM unnest(witness_ids) AS witnesses(witness_id)),
      'teamLinks', (SELECT jsonb_agg(jsonb_build_object('teamId', team_id)) FROM unnest(team_ids) AS teams(team_id))
    )
  ) AS result;
END;
$$;

REVOKE ALL ON FUNCTION public.gowitness_stage_save_chat(JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gowitness_stage_save_chat(JSONB) TO authenticated;
COMMIT;
