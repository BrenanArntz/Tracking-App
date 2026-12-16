import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const section = (start, end) => app.slice(app.indexOf(start), app.indexOf(end, app.indexOf(start)));
const ctx = {
  isDashboardTeamVisible: name => name !== 'Hidden',
  getEvangelistNames: names => names,
  document: { addEventListener() {} }, queueMicrotask, window: {}
};
runInNewContext([
  section('function getTimezoneDateParts', 'function utcToTimezoneDateTimeInput'),
  section('function eventDayOffset', 'function eventPlainDate'),
  section('function partitionWitnessChats', 'async function showRecentWitnessChats')
].join('\n'), ctx);
const chat = (date, chatTime, teamTimezone = 'America/Detroit') => ({
  date, chatTime, teamTimezone, groupName: 'Team', createdAt: '2026-12-15T06:05:00Z'
});

test('late entry at 11:55 pm and 1 am count once each on opposite team days', () => {
  const previous = chat('2026-12-14','23:55');
  const current = chat('2026-12-15','01:00');
  const days = ctx.partitionWitnessChats([previous, current, chat('2026-12-13','23:00'),
    chat('2026-12-16','00:00'), chat('', ''), { ...current, groupName: 'Hidden' }],
    new Date('2026-12-15T06:05Z'));
  assert.deepEqual([...days.today], [current]);
  assert.deepEqual([...days.yesterday], [previous]);
  assert.equal(days.nextRefresh, Date.parse('2026-12-16T05:00Z'));
});

test('each team uses its own midnight, including at year rollover', () => {
  const east = chat('2026-12-31','20:00');
  const west = chat('2026-12-31','20:00','America/Los_Angeles');
  const midnight = chat('2027-01-01','00:00');
  const days = ctx.partitionWitnessChats([east, west, midnight],new Date('2027-01-01T05:00Z'));
  assert.deepEqual([...days.today], [west, midnight]);
  assert.deepEqual([...days.yesterday], [east]);
  assert.equal(days.nextRefresh, Date.parse('2027-01-01T08:00Z'));
});

test('future times wait until due, legacy date-only chats use their conversation date', () => {
  const legacy = chat('2026-12-15','');
  const days = ctx.partitionWitnessChats([legacy, chat('2026-12-15','09:00')],new Date('2026-12-15T13:00Z'));
  assert.deepEqual([...days.today], [legacy]);
  assert.equal(days.nextRefresh, Date.parse('2026-12-15T14:00Z'));
});

test('Detroit spring and fall days end after 23 and 25 hours', () => {
  for (const [start, hours] of [['2026-03-08T05:00Z',23], ['2026-11-01T04:00Z',25]]) {
    const days = ctx.partitionWitnessChats([chat(start.slice(0,10),'00:00')], new Date(start));
    assert.equal(days.nextRefresh - Date.parse(start), hours * 3600000);
  }
});

test('both lists share one request and the next refresh reads fresh data', async () => {
  let calls = 0;
  ctx.currentUser = {};
  ctx.window.getSupabaseClient = () => ({ rpc(name) {
    assert.equal(name, 'dashboard_witness_chats');
    calls++;
    return {data: [], error: null};
  } });
  ctx.loadDashboardChatPages = makeQuery => makeQuery();
  const [today, yesterday] = await Promise.all([ctx.loadWitnessDays(), ctx.loadWitnessDays()]);
  assert.equal(today, yesterday);
  assert.equal(calls, 1);
  await ctx.loadWitnessDays();
  assert.equal(calls, 2);
});
