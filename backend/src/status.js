// Everything the Stats screen shows: the stat sheet, from the tests here and the day's life read from the tracker.

import { statSheet } from './stats.js';

// `life` is what the tracker's GET /api/improver/life sends, or null when the tracker cannot be reached.
export function statusFor({ day, life = null, tests = [], pastBest = {} }) {
  const byDay = new Map();
  for (const c of life?.checks ?? []) {
    if (c.day > day) continue;
    const ticks = byDay.get(c.day) ?? {};
    ticks[c.item] = c.count;
    byDay.set(c.day, ticks);
  }
  const sheet = statSheet({
    day, start: life?.start ?? null, ticksOn: (d) => byDay.get(d) ?? {}, hasTicks: byDay.size > 0,
    tests, pastBest, life: life?.life ?? {}, learned: life?.learned?.length ?? 0
  });
  const sorted = tests.filter((t) => t.date <= day).sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
  return { day, start: life?.start ?? null, plan: life?.plan ?? null, ...sheet, tests: [...sorted].reverse() };
}
