import assert from 'node:assert/strict';
import test from 'node:test';
import { mapTrackingAppChats, planTrackingAppChatSave } from './tracking-app-chats.mjs';
import { chats, users } from './tracking-app-fixture.mjs';

const defaultTeamId = 'gowitness-community';

test('historical chats keep original dates, attribution, and teams', () => {
  const [market, park] = mapTrackingAppChats(chats, users, defaultTeamId);
  assert.equal(market.occurredAt, '2026-12-10');
  assert.equal(market.submittedById, 'fixture-arin');
  assert.deepEqual(market.partnerAccountIds, ['fixture-jules']);
  assert.deepEqual(market.teamIds, [defaultTeamId, 'fixture-michigan']);
  assert.equal(park.submittedById, null);
  assert.throws(() => mapTrackingAppChats([chats[0], chats[0]], users, defaultTeamId), /unique/);
});

const save = { id: 'queued-chat-1', occurredAt: '2026-12-11T23:45', outcome: 7,
  submittedById: 'untrusted-client-author', partnerAccountIds: ['arin', 'jules', 'jules'],
  guestWitnesses: [{ name: 'River Guest' }], hearers: '3', professions: '1' };
const context = {
  submitterId: 'arin', legacyGroupId: 'north', defaultTeamId,
  membershipsByAccount: new Map([['arin', ['north']], ['jules', ['north', 'river']]]),
};

test('a save builds one row, one credit per witness, and one link per eligible team', () => {
  const result = planTrackingAppChatSave(save, context);
  assert.equal(result.legacyChat.id, save.id);
  assert.equal(result.legacyChat.author_id, 'arin');
  assert.equal(result.legacyChat.group_id, 'north');
  assert.equal(result.legacyChat.log_date, '2026-12-11');
  assert.deepEqual(result.legacyChat.evangelists, ['arin', 'jules', 'River Guest']);
  assert.deepEqual(result.witnessLinks.map(({ accountId }) => accountId), ['arin', 'jules']);
  assert.deepEqual(result.teamLinks.map(({ teamId }) => teamId), [defaultTeamId, 'north', 'river']);
  assert.deepEqual(result.counts, { heard: 3, professed: 1 });
  assert.deepEqual(planTrackingAppChatSave(save, context), result);
});

test('a missing legacy group uses the default and unknown counts remain distinct from zero', () => {
  const result = planTrackingAppChatSave({ ...save, hearers: '', professions: '0' },
    { ...context, legacyGroupId: null });
  assert.equal(result.legacyChat.group_id, defaultTeamId);
  assert.equal(result.legacyChat.heard_gospel_count, 0);
  assert.deepEqual(result.counts, { heard: null, professed: 0 });
  assert.throws(() => planTrackingAppChatSave({ ...save, professions: 4 }, context), /cannot exceed/);
  assert.throws(() => planTrackingAppChatSave({ ...save, hearers: -1 }, context), /nonnegative/);
});
