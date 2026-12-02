import { test } from 'node:test';
import assert from 'node:assert/strict';
import { habitRating, ratingFor, resultAt, statSheet } from '../src/stats.js';
import { TESTS } from '../src/statsData.js';
import { statusFor } from '../src/status.js';

test('status: the stats and the level, from the tests here and the ticks read from the tracker', () => {
  const c = (day, item, count = 1) => ({ day, item, count });
  const checks = [c('2026-12-07', 'main'), c('2026-12-07', 'flex'), c('2026-12-08', 'main'), c('2026-12-08', 'breathe'), c('2026-12-09', 'abs')];
  const tests = [{ id: 1, date: '2026-12-06', test: 'pushups', value: 20 }, { id: 2, date: '2026-12-09', test: 'pushups', value: 23 },
    { id: 3, date: '2026-12-06', test: 'wallsit', value: 50 }, { id: 4, date: '2026-12-10', test: 'plank', value: 90 }];   // the plank is in the future
  const life = { start: '2026-12-07', checks, learned: [], plan: { streak: 2, done: 2, of: 28 }, life: {} };
  const s = statusFor({ day: '2026-12-09', life, tests, pastBest: { pushups: 35 } });
  // Stats are ratings from 1 to 99, set at the stat check on Day 1 (Monday 7th). Tests up to 2 days after it count:
  // push-ups 23 is STR 28 (the line runs 15 reps at 20, 25 at 30), and the old record of 35 would be 36.
  const stat = (id) => s.stats.find((x) => x.id === id);
  assert.deepEqual([stat('STR').rating, stat('STR').tests[0].pastRating, stat('STR').change], [28, 36, null]);
  // The aim is the result of 5 ratings higher, so always more than you did: 33 is 29.5 reps, rounded up to 30.
  assert.equal(stat('STR').aims[0].text, 'do 30 push-ups in a row');
  // A 50 s wall sit is VIT 25. No plank yet: not rated, but its first aim comes from the other body tests (27 + 5).
  assert.deepEqual([stat('VIT').rating, stat('COR').measured, stat('COR').aims[0].text], [25, false, 'hold a plank for 55 seconds']);
  // A stat with no test is not rated, even with daily life behind it; mind stats wait for their tests.
  assert.deepEqual(['DIS', 'WIL', 'FOC'].map((id) => stat(id).rating), [null, null, null]);
  // The level is the average of the rated stats: (28 + 25) / 2, rounded.
  assert.deepEqual([s.level, s.title, s.rated, s.nextTitle], [27, 'Fighter', 2, { level: 40, title: 'Veteran', away: 13 }]);
  assert.deepEqual([s.check.last, s.check.next, s.check.inDays, s.check.provisional], ['2026-12-07', '2026-12-21', 12, false]);
  assert.deepEqual(s.tests.map((t) => t.id), [2, 3, 1]);        // newest first, nothing from the future
  assert.deepEqual(s.plan, { streak: 2, done: 2, of: 28 });
  // The stat check comes every 14 days from Day 1.
  const day15 = statusFor({ day: '2026-12-21', life, tests });
  assert.deepEqual([day15.check.today, day15.check.number], [true, 2]);
});

test('status: with the tracker out of reach the stats still work from the tests alone', () => {
  const s = statusFor({ day: '2026-12-09', life: null, tests: [{ id: 1, date: '2026-12-08', test: 'pushups', value: 20 }] });
  assert.deepEqual([s.stats.find((x) => x.id === 'STR').rating, s.start, s.plan, s.check.next], [25, null, null, null]);
});

// ---------- the ratings ----------
test('ratings: 1 is the very start, 99 is the best in the world; a time is better when lower', () => {
  const push = TESTS.find((t) => t.id === 'pushups'), row = TESTS.find((t) => t.id === 'row'), reach = TESTS.find((t) => t.id === 'sitreach');
  assert.deepEqual([ratingFor(push, 0), ratingFor(push, 20), ratingFor(push, 5000), resultAt(push, 99)], [1, 25, 99, 1000]);
  assert.deepEqual([ratingFor(row, 400), ratingFor(row, 130), ratingFor(row, 60)], [1, 50, 99]);
  assert.deepEqual([ratingFor(reach, -30), ratingFor(reach, 0)], [1, 40]);
  // Habits: 7 days in the year is 10, every day for a year is 99.
  assert.deepEqual([habitRating(0), habitRating(7), habitRating(365)], [1, 10, 99]);
});

test('a stat is made of its tests and the rest of the app: training, study, food', () => {
  // Two weeks of the main session and the most important task, one week of food on target; no study ticks yet.
  const twoWeeks = (d) => d >= '2026-12-06' && d < '2026-12-20';
  const food = ['13', '14', '15', '16', '17', '18', '19'].map((d) => ({ date: `2026-12-${d}`, kcal: 2050, protein: 90 }));
  const s = statSheet({
    day: '2026-12-20', hasTicks: true, ticksOn: (d) => (twoWeeks(d) ? { main: 1, task: 1 } : {}),
    tests: [{ id: 1, date: '2026-12-20', test: 'routine', value: 56 }],
    life: { food: { targets: { kcal: 2000, protein: 0 }, days: food }, wam: 73 }
  });
  const dis = s.stats.find((x) => x.id === 'DIS');
  // The questions give 50 (counted 3 times); main and task 14 days each give 20; study 1; food on target 7 days 10;
  // food logged 7 days 10. (150 + 20 + 20 + 1 + 10 + 10) / 8 = 26.4, so 26.
  assert.deepEqual(dis.parts.map((p) => [p.id, p.rating, p.weight]),
    [['routine', 50, 3], ['tick:main', 20, 1], ['tick:task', 20, 1], ['tick:study', 1, 1], ['diet', 10, 1], ['foodLog', 10, 1]]);
  assert.equal(dis.rating, 26);
  // A part that is not in use is left out, so an empty screen never pulls a stat down: no protein target here.
  assert.ok(!s.stats.find((x) => x.id === 'STR').parts.some((p) => p.id === 'protein'));
  // Knowledge has grades behind it, but no test yet, so it is not rated.
  assert.deepEqual([s.stats.find((x) => x.id === 'KNW').rating, s.check.provisional], [null, true]);
});
