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

test('spoken location ends at Notes even without dictation punctuation', () => {
  for (const cue of ['location Brighton dog walk notes', 'Location: Brighton dog walk. Notes:', 'Location, Brighton dog walk, notes']) {
    const transcript = 'Name Tom ' + cue + ' we talked about faith';
    const parsed = local(transcript);
    assert.equal(parsed.person, 'Tom');
    assert.equal(parsed.location, 'Brighton dog walk');
    assert.deepEqual(parsed.notes, ['We talked about faith.']);
    const ai = normalizeGeminiVoiceMemo({ person: 'Tom', notes: [cue + ' We talked about faith.'] }, durations, transcript);
    assert.equal(ai.location, 'Brighton dog walk');
    assert.deepEqual(ai.notes, ['We talked about faith.']);
  }
});

test('a misplaced location can be a separate AI note', () => {
  const transcript = 'location Brighton dog walk notes he took a leaflet';
  const parsed = normalizeGeminiVoiceMemo({ notes: ['Location Brighton dog walk.', 'He took a leaflet.'] }, durations, transcript);
  assert.equal(parsed.location, 'Brighton dog walk');
  assert.deepEqual(parsed.notes, ['He took a leaflet.']);
  assert.deepEqual(normalizeGeminiVoiceMemo({notes:['He shared his location.']}, durations, 'He shared his location.').notes, ['He shared his location.']);
});

test('all recording prompts work in sequence without punctuation, including partial AI responses', () => {
  const transcript = 'Name Alex progress number seven notes very friendly location Brighton dog walk when yesterday at 3:32 pm chat length thirty minutes church First Baptist Church witnesses Sam and June';
  for (const result of [local(transcript), normalizeGeminiVoiceMemo({notes:[transcript]}, durations, transcript, reference)]) {
    assert.equal(result.person, 'Alex');
    assert.equal(result.outcome, 7);
    assert.equal(result.location, 'Brighton dog walk');
    assert.equal(result.occurredAt, '2026-12-14T15:30');
    assert.equal(result.duration, 'long');
    assert.equal(result.church, 'First Baptist Church');
    assert.deepEqual(result.witnessNames, ['Sam','June']);
    assert.equal(result.notes.join(' ').toLowerCase().replace(/\.$/, ''), 'very friendly');
  }
});

test('reordered labels and ordinary words inside notes', () => {
  const transcript = 'location park name John date yesterday time 4 pm duration 30 minutes notes she goes to church every week and shared her location with me';
  for (const result of [local(transcript), normalizeGeminiVoiceMemo({notes:[]}, durations, transcript, reference)]) {
    assert.equal(result.person, 'John');
    assert.equal(result.location, 'park');
    assert.equal(result.occurredAt, '2026-12-14T16:00');
    assert.equal(result.church, '');
    assert.deepEqual(result.notes, ['She goes to church every week and shared her location with me.']);
  }
});

test('spoken progress overrides conflicting AI choices at every picker level', () => {
  const words = 'zero one two three four five six seven eight'.split(' ');
  for (const [level, word] of words.entries()) {
    for (const cue of [`progress ${level}`, `progress ${word}`, `progress level is ${word}`, `change the progress to #${level}`]) {
      const transcript = `Name Alex ${cue} notes receptive`;
      const ai = normalizeGeminiVoiceMemo({ outcome: (level + 1) % 9 }, durations, transcript, reference);
      for (const result of [local(transcript), ai]) {
        assert.equal(result.outcome, level, cue);
        assert.equal(result.person, 'Alex', cue);
        assert.deepEqual(result.notes, ['Receptive.'], cue);
      }
    }
  }
});

test('the last valid progress cue wins and unrelated numbers are ignored', () => {
  assert.equal(local('Progress 5, actually progress zero').outcome, 0);
  assert.equal(local('Progress was a number eight').outcome, 8);
  for (const text of ['Notes two people', 'Progress nine', 'Progress 12', 'Progress 3:30', 'Room number 4', 'Progress two minutes']) {
    assert.equal(local(text).outcome, undefined, text);
    assert.equal(normalizeGeminiVoiceMemo({}, durations, text, reference).outcome, undefined, text);
  }
});
