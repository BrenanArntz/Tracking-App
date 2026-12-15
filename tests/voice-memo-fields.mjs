import assert from 'node:assert/strict';
import { test } from 'node:test';
import { extractVoiceMemo, normalizeGeminiVoiceMemo } from '../voice-memo-fields.mjs';

const durations = [['short', '10 min', 10], ['long', '30 min', 30]];
const reference = '2026-12-15T11:15';
const local = text => extractVoiceMemo(text, reference, durations, new Date(reference));

test('only spoken date and time components replace the form values', () => {
  assert.equal(local('Yesterday').occurredAt, '2026-12-14T');
  assert.equal(local('Two days ago').occurredAt, '2026-12-13T');
  assert.equal(local('At 3:32 pm').occurredAt, 'T15:30');
  assert.equal(local('Yesterday at 3:32 pm').occurredAt, '2026-12-14T15:30');
  assert.equal(local('Location: Park').occurredAt, undefined);
});

test('progress alone supplies no counts, duration or notes', () => {
  const result = local('Number 7');
  assert.equal(result.outcome, 7);
  assert.equal(result.hearers, undefined);
  assert.equal(result.professions, undefined);
  assert.equal(result.duration, undefined);
  assert.deepEqual(result.notes, []);
  assert.equal(local('For zero minutes').duration, undefined);
});

test('invalid model fields do not replace valid form entries', () => {
  const result = normalizeGeminiVoiceMemo({
    person: ' ', location: 'Park', date: '2026-02-30', time: '13:41',
    durationMinutes: -1, outcome: 0, church: false, notes: [null, '  ']
  }, durations);
  assert.equal(result.person, '');
  assert.equal(result.church, '');
  assert.equal(result.location, 'Park');
  assert.equal(result.occurredAt, 'T13:30');
  assert.equal(result.duration, undefined);
  assert.equal(result.outcome, 0);
  assert.deepEqual(result.notes, []);
});
