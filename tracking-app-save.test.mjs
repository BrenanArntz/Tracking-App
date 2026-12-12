import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { mapTrackingAppFeed, planTrackingAppChatSave } from './tracking-app-chats.mjs';

const { PGlite } = await import(process.env.GOWITNESS_PGLITE_MODULE || '@electric-sql/pglite');
const trackerSchema = await readFile(
  new URL('../../Tracking-App/supabase-schema.sql', import.meta.url), 'utf8');
const saveSchema = await readFile(new URL('./tracking-app-save.sql', import.meta.url), 'utf8');
const stageSchema = await readFile(new URL('./tracking-app-stage.sql', import.meta.url), 'utf8');
const editSchema = await readFile(new URL('./tracking-app-stage-edit.sql', import.meta.url), 'utf8');
const feedSchema = await readFile(new URL('./tracking-app-stage-feed.sql', import.meta.url), 'utf8');

test('PostgreSQL inserts the chat and credit once, and rolls back an incomplete write', async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  // Supply only the managed Supabase objects the unchanged Tracker schema references.
  await db.exec(`
    CREATE ROLE anon;
    CREATE ROLE authenticated;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS UUID LANGUAGE SQL
      AS $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::UUID $$;
    CREATE FUNCTION auth.jwt() RETURNS JSONB LANGUAGE SQL AS 'SELECT NULL::JSONB';
    CREATE TABLE auth.users (
      id UUID PRIMARY KEY, email TEXT, created_at TIMESTAMPTZ, last_sign_in_at TIMESTAMPTZ
    );
    CREATE SCHEMA storage;
    CREATE TABLE storage.objects (bucket_id TEXT);
  `);
  await db.exec(trackerSchema);
  await db.exec(saveSchema);
  await db.exec(`
    INSERT INTO public.groups (id, name) VALUES
      ('community', 'GoWitness'), ('north', 'North'), ('river', 'River');
    INSERT INTO public.users (auth_user_id, full_name, email, group_id) VALUES
      ('arin', 'Arin Cedar', 'arin@example.test', 'north'),
      ('jules', 'Jules Fern', 'jules@example.test', 'river');
  `);

  const context = { submitterId: 'arin', legacyGroupId: 'north', defaultTeamId: 'community',
    membershipsByAccount: new Map([['arin', ['north']], ['jules', ['north', 'river']]]) };
  const submitted = { id: 'queued-chat-1', occurredAt: '2026-12-11T23:45', outcome: 7,
    partnerAccountIds: ['jules', 'jules'], hearers: '3', professions: '1' };
  const save = async (plan) => (await db.query(
    'SELECT * FROM gowitness_internal.save_chat($1::jsonb)', [JSON.stringify(plan)])).rows[0];
  const counts = async () => (await db.query(`
    SELECT
      (SELECT count(*)::INTEGER FROM public.chat_logs) AS chats,
      (SELECT count(*)::INTEGER FROM gowitness_internal.chat_saves) AS receipts,
      (SELECT count(*)::INTEGER FROM gowitness_internal.chat_witnesses) AS witnesses,
      (SELECT count(*)::INTEGER FROM gowitness_internal.chat_teams) AS teams
  `)).rows[0];
  const plan = planTrackingAppChatSave(submitted, context);

  const results = await Promise.all([save(plan), save(plan)]);
  assert.deepEqual(results.map(({ created }) => created).sort(), [false, true]);
  assert.ok(results.every(({ chat_id }) => chat_id === submitted.id));
  assert.deepEqual(await counts(), { chats: 1, receipts: 1, witnesses: 2, teams: 3 });

  const changedMemberships = planTrackingAppChatSave(submitted, {
    ...context, legacyGroupId: 'river', membershipsByAccount: new Map(),
  });
  assert.deepEqual(await save(changedMemberships), { chat_id: submitted.id, created: false });
  const teams = await db.query('SELECT team_id FROM gowitness_internal.chat_teams ORDER BY team_id');
  assert.deepEqual(teams.rows.map(({ team_id }) => team_id), ['community', 'north', 'river']);
  const legacyRows = await db.query(
    'SELECT id, group_id, author_id, heard_gospel_count, professed_count FROM public.chat_logs');
  assert.deepEqual(legacyRows.rows, [{
    id: submitted.id, group_id: 'north', author_id: 'arin', heard_gospel_count: 3, professed_count: 1,
  }]);
  await assert.rejects(save(planTrackingAppChatSave({ ...submitted, notes: 'Changed' }, context)),
    { code: '23505' });
  await assert.rejects(save(planTrackingAppChatSave(submitted, { ...context, submitterId: 'jules' })),
    { code: '23505' });

  const invalidTeam = planTrackingAppChatSave({ ...submitted, id: 'queued-chat-2' }, {
    ...context, membershipsByAccount: new Map([['arin', ['missing']]]),
  });
  await assert.rejects(save(invalidTeam), { code: '23503' });
  assert.deepEqual(await counts(), { chats: 1, receipts: 1, witnesses: 2, teams: 3 });
  const corrected = planTrackingAppChatSave({ ...submitted, id: 'queued-chat-2' }, context);
  assert.deepEqual(await save(corrected), { chat_id: 'queued-chat-2', created: true });

  await db.exec('SET ROLE authenticated');
  await assert.rejects(save(plan), { code: '42501' });
  await db.exec('RESET ROLE');

  await db.exec(stageSchema);
  const testAccount = 'b4e17d00-630f-4b68-a58c-666d8eb1e052';
  await db.query('INSERT INTO auth.users (id) VALUES ($1::uuid)', [testAccount]);
  await db.query(`INSERT INTO public.users (auth_user_id, full_name, email, group_id)
    VALUES ($1, 'Fictional Tester', 'fixture@example.test', 'north')`, [testAccount]);
  await db.query("SELECT set_config('request.jwt.claim.sub', $1, false)", [testAccount]);
  await db.exec('SET ROLE authenticated');
  const stageChat = { ...submitted, id: '0e1ab6d5-cf08-47a6-99aa-8aa283680a68', submittedById: 'jules' };
  const stageSave = async () => (await db.query(
    'SELECT * FROM public.gowitness_stage_save_chat($1::jsonb)', [JSON.stringify(stageChat)])).rows[0];
  await assert.rejects(stageSave(), { code: '42501' });
  await db.exec('RESET ROLE');
  await db.query("INSERT INTO gowitness_internal.stage_test_accounts VALUES ($1::uuid, 'north')", [testAccount]);
  await db.exec('SET ROLE authenticated');
  assert.deepEqual(await stageSave(), { chat_id: stageChat.id, created: true });
  assert.deepEqual(await stageSave(), { chat_id: stageChat.id, created: false });
  await db.exec('RESET ROLE');
  assert.deepEqual((await db.query('SELECT author_id FROM public.chat_logs WHERE id = $1', [stageChat.id])).rows,
    [{ author_id: testAccount }]);

  await db.query(`INSERT INTO gowitness_internal.stage_test_witnesses VALUES
    ($1::uuid, 'sample-account-alex', 'jules')`, [testAccount]);
  await db.query(`INSERT INTO gowitness_internal.stage_test_team_memberships VALUES
    ($1::uuid, $1::text, 'north'), ($1::uuid, 'jules', 'north'), ($1::uuid, 'jules', 'river')`, [testAccount]);
  const multiChat = { ...stageChat, id: '98d4bd67-9e94-412b-9845-8455ae9f01db',
    witnessKeys: ['sample-account-alex', 'sample-account-alex'], teamIds: ['untrusted-team'] };
  const saveMulti = async (chat) => (await db.query(
    'SELECT * FROM public.gowitness_stage_save_chat($1::jsonb)', [JSON.stringify(chat)])).rows[0];
  await db.exec('SET ROLE authenticated');
  await assert.rejects(saveMulti({ ...multiChat, witnessKeys: ['unapproved'] }), { code: '22023' });
  assert.equal((await saveMulti(multiChat)).created, true);
  assert.equal((await saveMulti({ ...multiChat, witnessKeys: ['sample-account-alex'] })).created, false);
  await db.exec('RESET ROLE');
  const credit = await db.query(`
    SELECT ARRAY(SELECT account_id FROM gowitness_internal.chat_witnesses WHERE chat_id = $1 ORDER BY account_id) AS witnesses,
           ARRAY(SELECT team_id FROM gowitness_internal.chat_teams WHERE chat_id = $1 ORDER BY team_id) AS teams
  `, [multiChat.id]);
  assert.deepEqual(credit.rows, [{ witnesses: [testAccount, 'jules'], teams: ['north', 'river'] }]);

  await db.exec(editSchema);
  await db.exec(feedSchema);
  await db.exec('SET ROLE authenticated');
  const { rows: [{ feed }] } = await db.query('SELECT public.gowitness_stage_chat_feed() AS feed');
  const loaded = mapTrackingAppFeed(feed, context.defaultTeamId);
  assert.equal(loaded.length, 2);
  for (const team of [context.defaultTeamId, 'north', 'river']) {
    assert.equal(loaded.filter((chat) => chat.sourceId === multiChat.id && chat.teamIds.includes(team)).length, 1);
  }
  assert.equal(loaded.filter((chat) => chat.sourceId === stageChat.id && chat.teamIds.includes('river')).length, 0);
  const initialVersion = loaded.find((chat) => chat.sourceId === multiChat.id).stagingVersion;
  const edit = async (notes, version, extra = {}) => (await db.query(
    'SELECT public.gowitness_stage_edit_chat($1::jsonb) AS result',
    [JSON.stringify({ id: multiChat.id, version, notes, ...extra })],
  )).rows[0].result;
  const authorEdit = await edit('Author edit', initialVersion);
  await assert.rejects(edit('Stale update', initialVersion), { code: '40001' });
  await assert.rejects(edit('Spoofed author', authorEdit.version, { author_id: 'jules' }), { code: '22023' });
  await db.exec('RESET ROLE');

  const witness = 'd79ad3ce-ed1b-48f9-a126-d3846ae80fd5';
  const admin = 'e555355f-095d-4630-bdb9-c75bface4b64';
  const outsider = 'deca61db-bd52-4784-b34e-ad713ab6532e';
  await db.query('INSERT INTO auth.users (id) SELECT unnest($1::uuid[])', [[witness, admin, outsider]]);
  await db.query(`INSERT INTO public.users (auth_user_id, full_name, email, group_id)
    VALUES ($1, 'Fictional Witness', 'witness@example.test', 'north')`, [witness]);
  await db.query('INSERT INTO gowitness_internal.stage_test_witnesses VALUES ($1::uuid, $2, $3)',
    [testAccount, 'actual-fictional-witness', witness]);
  await db.query('INSERT INTO gowitness_internal.chat_witnesses VALUES ($1, $2)', [multiChat.id, witness]);
  await db.query(`INSERT INTO gowitness_internal.stage_test_team_admins VALUES
    ($1::uuid, $2::uuid, 'river'), ($1::uuid, $3::uuid, 'community')`, [testAccount, admin, outsider]);
  await db.exec('SET ROLE authenticated');
  await db.query("SELECT set_config('request.jwt.claim.sub', $1, false)", [witness]);
  assert.equal((await db.query(
    "SELECT jsonb_array_length(public.gowitness_stage_chat_feed()->'chats') AS count")).rows[0].count, 1);
  const witnessEdit = await edit('Witness edit', authorEdit.version);
  await db.query("SELECT set_config('request.jwt.claim.sub', $1, false)", [admin]);
  const adminEdit = await edit('Team admin edit', witnessEdit.version);
  await db.query("SELECT set_config('request.jwt.claim.sub', $1, false)", [outsider]);
  await assert.rejects(edit('Unrelated team admin', adminEdit.version), { code: '42501' });
  await db.exec('RESET ROLE');
  assert.deepEqual((await db.query('SELECT author_id, notes FROM public.chat_logs WHERE id = $1', [multiChat.id])).rows,
    [{ author_id: testAccount, notes: 'Team admin edit' }]);
  await db.exec('SET ROLE authenticated');
  await db.query("SELECT set_config('request.jwt.claim.sub', $1, false)", ['65274006-bd5a-4ab2-a3e9-79e649a484a4']);
  await assert.rejects(db.query('SELECT public.gowitness_stage_chat_feed()'), { code: '42501' });
  await db.exec('RESET ROLE');
});
