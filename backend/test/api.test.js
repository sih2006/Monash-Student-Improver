import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/api.js';
import { openDatabase } from '../src/db.js';
import { createStore } from '../src/store.js';

const TODAY = '2026-11-20';

// A stand-in for the tracker's GET /api/improver/life. `answer` is what it sends; null means it cannot be reached.
function fakeTracker(answer) {
  return { url: 'http://tracker.test', calls: 0, async life() { this.calls += 1; if (!answer) throw new Error('fetch failed'); return answer; } };
}

// Calls the app without a network: a fake request and a response that records what was sent.
async function call(app, method, address, body) {
  const chunks = body === undefined ? [] : [Buffer.from(JSON.stringify(body))];
  const req = {
    method, url: address, headers: body === undefined ? {} : { 'content-type': 'application/json' }, socket: { remoteAddress: '127.0.0.1' },
    async *[Symbol.asyncIterator]() { yield* chunks; }, on() {}
  };
  return new Promise((resolve) => {
    const res = {
      statusCode: 0, headers: {}, headersSent: false,
      writeHead(status, headers) { this.statusCode = status; Object.assign(this.headers, headers ?? {}); this.headersSent = true; return this; },
      setHeader(k, v) { this.headers[k] = v; },
      end(data) { resolve({ status: this.statusCode, body: data ? JSON.parse(String(data)) : null }); }
    };
    app(req, res);
  });
}

const LIFE = {
  start: '2026-11-16', checks: [{ day: '2026-11-16', item: 'main', count: 1 }], learned: ['plank'], gear: ['Jump rope'],
  techniques: [{ id: 'plank', name: 'Plank', cues: ['Squeeze your glutes.'] }], plan: { streak: 1, done: 1, of: 28 }, life: {},
  legacy: { tests: [{ id: 9, date: '2026-11-18', test: 'pushups', value: 21 }, { id: 10, date: '2026-11-18', test: 'flying', value: 3 }], pastBest: { pushups: 40, rope: '' } }
};

test('stats: the tests and old records kept by the tracker are copied over once', async () => {
  const store = createStore(openDatabase(':memory:'));
  const app = createApp({ store, tracker: fakeTracker(LIFE), webDir: '.', today: () => TODAY });
  let r = (await call(app, 'GET', '/api/stats')).body;
  assert.equal(r.tracker.ok, true);
  assert.deepEqual(r.status.tests.map((t) => [t.test, t.value]), [['pushups', 21]]);     // an unknown test is dropped
  assert.deepEqual(r.pastBest, { pushups: 40 });
  const str = r.status.stats.find((s) => s.id === 'STR');
  assert.deepEqual([str.parts[0].rating, str.tests[0].pastRating, r.status.check.last], [26, 40, '2026-11-16']);   // 21 reps is 26, 40 reps is 40
  assert.deepEqual([r.gear, r.techniques.length, r.status.plan.streak], [['Jump rope'], 1, 1]);
  // Asking again does not copy them a second time.
  r = (await call(app, 'GET', '/api/stats')).body;
  assert.equal(r.status.tests.length, 1);
});

test('tests: saved, checked and removed; old records are kept when the tracker is away', async () => {
  const store = createStore(openDatabase(':memory:'));
  const app = createApp({ store, tracker: fakeTracker(null), webDir: '.', today: () => TODAY });
  let r = (await call(app, 'POST', '/api/tests', { test: 'vocab', value: 60, date: '2026-11-17' })).body;
  assert.equal(r.tracker.ok, false);
  assert.equal(r.status.stats.find((s) => s.id === 'KNW').parts[0].rating, 54);   // 60% right: 56% is 50, 65% is 60
  assert.equal((await call(app, 'POST', '/api/tests', { test: 'sitreach', value: -8 })).status, 200);   // short of the toes is fine
  assert.equal((await call(app, 'POST', '/api/tests', { test: 'pushups', value: -3 })).status, 400);
  assert.equal((await call(app, 'POST', '/api/tests', { test: 'flying', value: 3 })).status, 400);
  assert.equal((await call(app, 'POST', '/api/tests', { test: 'pushups', value: 3, date: 'soon' })).status, 400);
  r = (await call(app, 'PUT', '/api/settings', { pastBest: { pushups: 40, rope: '' } })).body;
  assert.deepEqual(r.pastBest, { pushups: 40 });
  for (const t of r.status.tests) r = (await call(app, 'DELETE', `/api/tests/${t.id}`, {})).body;
  assert.equal(r.status.tests.length, 0);
  assert.equal((await call(app, 'DELETE', '/api/tests/999', {})).status, 404);
  // Changes must be JSON, so a form on another site cannot send them.
  const plain = await new Promise((resolve) => {
    const res = { headersSent: false, writeHead(s) { this.s = s; this.headersSent = true; return this; }, setHeader() {}, end(d) { resolve(this.s); } };
    app({ method: 'POST', url: '/api/tests', headers: {}, socket: {}, async *[Symbol.asyncIterator]() {}, on() {} }, res);
  });
  assert.equal(plain, 415);
});
