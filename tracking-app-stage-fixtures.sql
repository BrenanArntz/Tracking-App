-- Apply only to tracking-app-dev after linking the fictional QA account.
BEGIN;
DO $$
DECLARE
  tester UUID;
  primary_team CONSTANT TEXT := 'gowitness-qa-fictional-team';
  shared_team CONSTANT TEXT := 'gowitness-qa-shared-team';
  alex_team CONSTANT TEXT := 'gowitness-qa-market-team';
  jordan_team CONSTANT TEXT := 'gowitness-qa-park-team';
  alex CONSTANT TEXT := 'gowitness-qa-witness-alex';
  jordan CONSTANT TEXT := 'gowitness-qa-witness-jordan';
BEGIN
  SELECT account.auth_user_id INTO STRICT tester
  FROM gowitness_internal.stage_test_accounts AS account
  JOIN auth.users AS auth_user ON auth_user.id = account.auth_user_id
  JOIN public.users AS profile ON profile.auth_user_id = account.auth_user_id::TEXT
  WHERE auth_user.email = 'gowitness.qa@example.test'
    AND profile.email = auth_user.email AND profile.group_id = primary_team
    AND account.team_id = primary_team;

  INSERT INTO public.groups (id, name) VALUES
    (shared_team, 'GoWitness QA Shared Team'), (alex_team, 'GoWitness QA Market Team'),
    (jordan_team, 'GoWitness QA Park Team')
  ON CONFLICT (id) DO NOTHING;
  IF (SELECT count(*) FROM public.groups WHERE (id, name) IN (
    (shared_team, 'GoWitness QA Shared Team'), (alex_team, 'GoWitness QA Market Team'),
    (jordan_team, 'GoWitness QA Park Team')
  )) <> 3 THEN RAISE EXCEPTION 'Unexpected staging fixture teams'; END IF;

  INSERT INTO public.users (auth_user_id, full_name, email, role, group_id) VALUES
    (alex, 'Alex QA Fixture', 'gowitness.qa.alex@example.test', 'member', alex_team),
    (jordan, 'Jordan QA Fixture', 'gowitness.qa.jordan@example.test', 'member', jordan_team)
  ON CONFLICT (auth_user_id) DO NOTHING;
  IF (SELECT count(*) FROM public.users WHERE (auth_user_id, email, group_id) IN (
    (alex, 'gowitness.qa.alex@example.test', alex_team),
    (jordan, 'gowitness.qa.jordan@example.test', jordan_team)
  )) <> 2 THEN RAISE EXCEPTION 'Unexpected staging fixture witness profiles'; END IF;

  INSERT INTO gowitness_internal.stage_test_witnesses (tester_id, witness_key, account_id) VALUES
    (tester, 'sample-account-alex', alex), (tester, 'sample-account-jordan', jordan)
  ON CONFLICT DO NOTHING;
  IF (SELECT count(*) FROM gowitness_internal.stage_test_witnesses
    WHERE tester_id = tester AND (witness_key, account_id) IN (
      ('sample-account-alex', alex), ('sample-account-jordan', jordan)
    )) <> 2 THEN RAISE EXCEPTION 'Unexpected staging fixture witness mappings'; END IF;

  INSERT INTO gowitness_internal.stage_test_team_memberships (tester_id, account_id, team_id) VALUES
    (tester, tester::TEXT, primary_team), (tester, tester::TEXT, shared_team),
    (tester, alex, alex_team), (tester, alex, shared_team),
    (tester, jordan, jordan_team), (tester, jordan, shared_team)
  ON CONFLICT DO NOTHING;
END;
$$;
COMMIT;
