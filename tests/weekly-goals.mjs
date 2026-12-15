// Run against a disposable PostgreSQL instance via PGlite, never the hosted project.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
const { PGlite } = await import(process.env.PGLITE_PATH || '@electric-sql/pglite');
const db = new PGlite();
try {
  await db.exec(`
    CREATE ROLE anon;
    CREATE ROLE authenticated;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS
      $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql AS 'SELECT NULL::jsonb';
    CREATE TABLE auth.users (id UUID PRIMARY KEY, email TEXT, created_at TIMESTAMPTZ, last_sign_in_at TIMESTAMPTZ);
    CREATE SCHEMA storage;
    CREATE TABLE storage.objects (bucket_id TEXT);
  `);
  await db.exec(await readFile('supabase-schema.sql','utf8'));
  const migration = await readFile('supabase/migrations/20261215010000_weekly_goals.sql','utf8');
  await db.exec(migration);
  await db.exec(migration);
  const [a,b,c,d] = Array.from({length:4},()=>randomUUID());
  await db.exec("INSERT INTO groups(id,name,timezone) VALUES ('a','North','America/Detroit'),('b','South','UTC')");
  for (const [id,team] of [[a,'a'],[b,'a'],[c,'b'],[d,null]]) {
    await db.query("INSERT INTO users(auth_user_id,full_name,email,group_id) VALUES ($1,'Tester',$2,$3)",[id,id+'@example.test',team]);
  }
  async function login(id) {
    await db.exec('RESET ROLE');
    await db.query("SELECT set_config('request.jwt.claim.sub',$1,false)",[id]);
    await db.exec('SET ROLE authenticated');
  }
  const goal = async (action='read',unit=null,target=null,revision=null) =>
    (await db.query('SELECT public.gowitness_weekly_goals($1,$2,$3,$4,$5) AS data',['Asia/Tokyo',action,unit,target,revision])).rows[0].data;
  async function chat(id) {
    await db.exec('RESET ROLE');
    await db.query(`INSERT INTO chat_logs(id,group_id,author_id,person_name,log_date,chat_duration,evangelists)
      VALUES ($1,'a',$2,'Example',(now() AT TIME ZONE 'America/Detroit')::date,'about-30m',ARRAY[$2,$3,$3])`,[id,a,b]);
    await login(a);
  }
  await chat('prior');
  await assert.rejects(goal('save','minutes',13));
  let first=await goal('save','chats',1);
  assert.equal(first.mine.value,0);
  assert.equal(first.zone,'America/Detroit');
  await assert.rejects(goal('save','chats',3));
  await login(b);
  await goal('save','minutes',60);
  await chat('one');
  const hit=await goal();
  assert.equal(hit.mine.value,1);
  assert.equal(hit.celebrate,true);
  assert.equal((await goal()).celebrate,false);
  assert.equal(hit.people.length,2);
  const react = (recipient,selected,week=hit.week,emoji='🔥') => db.query(
    "SELECT gowitness_weekly_goals('UTC','react',null,null,null,$1,$2,$3,$4) AS data",
    [recipient,emoji,selected,week]).then(r=>r.rows[0].data.reactions);
  assert.equal(new Date(hit.week).getUTCDay(),3);
  await assert.rejects(react(a,true));
  await assert.rejects(react(b,true)); // unfinished
  await login(c);
  await assert.rejects(react(a,true)); // other team
  await login(b);
  await assert.rejects(react(a,true,'2000-01-01'));
  await assert.rejects(react(a,true,hit.week,'invalid'));
  assert.equal((await react(a,true))[0].total,1);
  assert.equal((await react(a,true))[0].total,1);
  await login(a);
  assert.equal((await goal()).reactions[0].selected,false);
  await login(b);
  assert.equal((await react(a,false)).length,0);
  assert.equal((await react(a,false)).length,0);
  const minutes=await goal();
  assert.equal(minutes.mine.value,30);
  await goal('save','minutes',15,minutes.mine.revision);
  const lowered=await goal();
  assert.equal(lowered.mine.value,30);
  assert.ok(lowered.mine.reached);
  assert.equal(lowered.celebrate,false);
  await chat('two');
  assert.equal((await goal()).mine.value,2);
  await goal('remove',null,null,first.mine.revision);
  assert.equal((await goal('save','chats',1)).mine.value,0);
  await chat('three');
  assert.equal((await goal()).celebrate,false);
  await db.exec("RESET ROLE; DELETE FROM chat_logs WHERE id='three'");
  await login(a);
  assert.equal((await goal()).mine.value,0);
  // Simulate a previous week, then check carryover across a new weekly period.
  await db.exec('RESET ROLE');
  await db.query("UPDATE gowitness_internal.weekly_targets SET week_start=week_start-7, created_at=created_at-interval '7 days', changed_at=changed_at-interval '7 days' WHERE account_id=$1",[a]);
  await db.exec("DELETE FROM chat_logs WHERE id='prior'; UPDATE chat_logs SET log_date=log_date-7 WHERE id='one'");
  await login(a);
  const next = await goal();
  assert.equal(next.weeks.length,2);
  assert.equal(next.mine.value,1);
  await db.exec("RESET ROLE; UPDATE chat_logs SET log_date=log_date-7 WHERE id='two'");
  await login(a);
  const reset = await goal();
  assert.equal(reset.mine.value,0);
  assert.equal(reset.weeks.length,1);
  assert.equal(reset.weeks[0],new Date(Date.parse(reset.week)-7*86400000).toISOString().slice(0,10));
  await goal('save','minutes',120,reset.mine.revision);
  assert.equal((await goal()).weeks.length,1);
  await chat('current');
  assert.equal((await goal()).mine.value,30);
  await db.exec("RESET ROLE; UPDATE chat_logs SET chat_duration='90m-plus' WHERE id='current'");
  await login(a);
  assert.equal((await goal()).mine.value,90);
  await login(c);
  assert.equal((await goal()).people.length,0);
  await login(d);
  const solo=await goal('save','minutes',30);
  assert.equal(solo.zone,'Asia/Tokyo');
  assert.equal(solo.people.length,0);
  await assert.rejects(db.query('SELECT * FROM gowitness_internal.weekly_targets'));
  await login('');
  await assert.rejects(goal());
  // Simulate the Detroit spring DST transition without altering the host clock.
  // Only the disposable copy of the function uses the test clock.
  await db.exec('RESET ROLE');
  await db.exec(migration.replaceAll('now()', "current_setting('test.goal_clock')::timestamptz"));
  const clock = async instant => db.query("SELECT set_config('test.goal_clock',$1,false)",[instant]);
  const owner = randomUUID();
  await db.query("INSERT INTO users(auth_user_id,full_name,email,group_id) VALUES ($1,'Preview','preview@example.test','a')",[owner]);
  async function addAt(id,instant) {
    await db.exec('RESET ROLE');
    await clock(instant);
    await db.query(`INSERT INTO chat_logs(id,group_id,author_id,person_name,log_date,chat_duration)
      VALUES ($1,'a',$2,'Preview',($3::timestamptz AT TIME ZONE 'America/Detroit')::date,'about-30m')`,[id,owner,instant]);
    await login(owner);
  }
  await login(owner);
  await clock('2026-03-06T15:00:00Z');
  const partial = await goal('save','minutes',60);
  assert.equal(partial.week,'2026-03-04');
  await addAt('friday','2026-03-06T16:00:00Z');
  await addAt('tuesday','2026-03-11T03:59:59Z');
  const completed = await goal();
  assert.equal(completed.mine.value,60);
  assert.equal(completed.celebrate,true);
  await clock('2026-03-11T04:00:00Z');
  const wednesday = await goal();
  assert.equal(wednesday.week,'2026-03-11');
  assert.equal(wednesday.mine.value,0);
  assert.deepEqual(wednesday.weeks,['2026-03-04']);
  await addAt('newweek','2026-03-11T04:01:00Z');
  await addAt('nextday','2026-03-12T12:00:00Z');
  assert.equal((await goal()).celebrate,true);
  assert.equal((await goal()).celebrate,false);
  console.log('Weekly goal database checks passed');
} finally {
  await db.close();
}
