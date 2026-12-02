import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkLine, statRows, wellbeingNote } from '../js/stats.js';

const fitness = (over = {}) => ({ stats: [], tests: [], ...over });

test('stat rows: a rating from 1 to 99, every part it is made of, and a body target set a little high', () => {
  const t = (id, name, unit, pastBest = null, pastRating = null) => ({ id, name, unit, needs: [], pastBest, pastRating });
  const rows = statRows(fitness({ stats: [
    { id: 'STR', area: 'body', name: 'Strength', rating: 19, measured: true, change: 3, now: 21,
      parts: [{ test: true, label: 'Push-ups in a row', value: 20, unit: 'reps', rating: 25 }, { test: false, label: 'Protein target met (Food)', detail: '3 days in the last year', rating: 2 }],
      aims: [{ text: 'do 25 push-ups in a row' }], tests: [t('pushups', 'Push-ups in a row', 'reps', 35, 36)] },
    { id: 'COR', area: 'body', name: 'Core', rating: null, measured: false, change: null, now: null, parts: [],
      aims: [{ text: 'hold a plank for 55 seconds' }], tests: [t('plank', 'Plank', 'seconds')] },
    { id: 'WEL', area: 'mind', name: 'Wellbeing', rating: 60, measured: true, change: null, now: null,
      parts: [{ test: true, label: 'How the last two weeks felt', value: 60, unit: 'points', rating: 60 }], aims: [], tests: [] }
  ] }));
  assert.deepEqual([rows[0].percent, rows[0].note], [19,
    'Push-ups in a row: 20 reps = 25 · Protein target met (Food): 3 days in the last year = 2 · old record 35 reps = 36 · a check today would give 21']);
  assert.equal(rows[0].aim, 'At your current stats you should be able to do 25 push-ups in a row if you give it everything.');
  assert.deepEqual([rows[1].note, rows[1].aim], ['Not rated yet: do one of its tests', 'At your level, your first test should reach: hold a plank for 55 seconds.']);
  assert.deepEqual([rows[2].area, rows[2].aim], ['mind', '']);   // no push on mind stats
});

test('a low wellbeing check gets a gentle word, never a verdict', () => {
  assert.match(wellbeingNote(fitness({ tests: [{ test: 'who5', value: 40 }, { test: 'who5', value: 80 }] })), /counselling/);
  assert.equal(wellbeingNote(fitness({ tests: [{ test: 'who5', value: 72 }] })), '');
  assert.equal(wellbeingNote(fitness({ tests: [] })), '');
});

test('the check line: none yet, today, or how many days away', () => {
  const at = (check) => checkLine(fitness({ check }));
  assert.equal(at({ next: null }).title, 'No stat checks yet');
  assert.equal(at({ next: '2026-12-07', today: true, grace: 2 }).tone, 'warn');
  assert.equal(at({ next: '2026-12-07', today: false, inDays: 5, provisional: true }).title, 'First stat check in 5 days');
  assert.equal(at({ next: '2026-12-21', today: false, inDays: 1, provisional: false, number: 1 }).title, 'Next stat check tomorrow');
});
