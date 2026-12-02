// The improver's API: the stats, the tests, and your old records.
//
// The stats need daily life from the tracker (food, sleep, training, study, spending, grades). That is read
// from the tracker's GET /api/improver/life on every call. If the tracker cannot be reached, the stats still work from
// the tests alone, and the answer says so.

import { timingSafeEqual } from 'node:crypto';

import { isDay, todayIn } from './days.js';
import { HttpError, check, createRouter, readJson, sendJson, sendStatic } from './http.js';
import { resultAt, roundResult } from './stats.js';
import * as DATA from './statsData.js';
import * as CONTENT from './testContent.js';
import { statusFor } from './status.js';

const SMALL = 64 * 1024;
const SCALE = [1, 10, 25, 50, 75, 90, 99];

// What never changes: the tests, the stats, the titles and the questions.
export const GUIDE = {
  tests: DATA.TESTS, stats: DATA.STATS, titles: DATA.TITLES, signals: DATA.SIGNALS, content: CONTENT,
  checkEvery: DATA.CHECK_EVERY, ratingMax: DATA.RATING_MAX,
  // What a few ratings stand for on each test, for the table on the page.
  scale: { ratings: SCALE, rows: DATA.TESTS.filter((t) => t.can).map((t) => ({ name: t.name, unit: t.unit, gym: Boolean(t.needs), values: SCALE.map((r) => roundResult(t, resultAt(t, r))) })) }
};

export function createApp({ store, tracker, webDir, today = () => todayIn(), token = '', log = () => {}, now = () => Date.now() }) {
  const router = createRouter();
  const route = (method, pattern, handler) => router.add(method, pattern, { handler, limit: SMALL });

  const dayOf = (value) => {
    if (value === undefined || value === null || value === '') return today();
    if (!isDay(value)) throw new HttpError(400, 'invalid', 'A date looks like 2026-12-07.', 'date');
    return value;
  };
  const pastBests = (value) => {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new HttpError(400, 'invalid', 'Old records must be a list of tests.', 'pastBest');
    const out = {};
    for (const test of DATA.TESTS.filter((t) => t.kind === 'number')) {
      if (value[test.id] !== undefined && value[test.id] !== null && value[test.id] !== '') out[test.id] = check.number(value[test.id], test.id, { min: test.min ?? 0, max: 100000 });
    }
    return out;
  };

  // The first time the tracker answers, the tests and old records it kept from before the split are copied here once.
  function importOnce(life) {
    if (store.getSetting('imported', false) || !life?.legacy) return;
    if (store.listTests().length === 0) {
      for (const t of life.legacy.tests ?? []) {
        if (DATA.TESTS.some((x) => x.id === t.test) && isDay(t.date) && Number.isFinite(t.value)) store.insertTest(t);
      }
    }
    if (Object.keys(store.getSetting('pastBest', {})).length === 0) store.setSetting('pastBest', pastBests(life.legacy.pastBest ?? {}));
    store.setSetting('imported', true);
  }

  async function statsFor(day) {
    let life = null, trackerError = null;
    try {
      life = await tracker.life(day);
      importOnce(life);
    } catch (error) {
      trackerError = error.message;
    }
    const pastBest = store.getSetting('pastBest', {});
    return {
      status: statusFor({ day, life, tests: store.listTests(), pastBest }),
      pastBest,
      gear: life?.gear ?? [],
      techniques: life?.techniques ?? [],
      tracker: { url: tracker.url, ok: life !== null, error: trackerError },
      guide: GUIDE
    };
  }

  route('GET', '/api/stats', ({ query }) => statsFor(dayOf(query.get('date'))));

  route('POST', '/api/tests', ({ body }) => {
    const test = DATA.TESTS.find((x) => x.id === body.test);
    if (!test) throw new HttpError(400, 'invalid', 'Pick one of the tests.', 'test');
    store.insertTest({ date: dayOf(body.date), test: test.id, value: check.number(body.value, 'value', { min: test.min ?? 0, max: 100000 }) });
    return statsFor(today());
  });

  route('DELETE', '/api/tests/:id', ({ params }) => {
    if (!store.deleteTest(check.id(params.id))) throw new HttpError(404, 'not_found', 'That test does not exist.');
    return statsFor(today());
  });

  route('PUT', '/api/settings', ({ body }) => {
    if (body.pastBest !== undefined) store.setSetting('pastBest', pastBests(body.pastBest));
    return statsFor(today());
  });

  // ----- the access token, as in the tracker -----
  const tokenMatches = (header) => {
    const given = Buffer.from((header ?? '').replace(/^Bearer /, ''));
    const wanted = Buffer.from(token);
    return given.length === wanted.length && timingSafeEqual(given, wanted);
  };
  const GUESSES = 5, WINDOW = 15 * 60 * 1000;
  const wrongGuesses = new Map();
  function checkToken(req) {
    const address = req.socket.remoteAddress ?? 'unknown';
    const record = wrongGuesses.get(address);
    if (record && now() - record.since > WINDOW) wrongGuesses.delete(address);
    const current = wrongGuesses.get(address);
    if (current && current.count >= GUESSES) throw new HttpError(429, 'too_many_guesses', 'Too many wrong tokens. Wait 15 minutes, then try again.');
    if (tokenMatches(req.headers.authorization)) { wrongGuesses.delete(address); return; }
    if (current) current.count += 1;
    else wrongGuesses.set(address, { count: 1, since: now() });
    throw new HttpError(401, 'no_token', 'This app is locked. Enter the access token.');
  }

  return async function handle(req, res) {
    const started = Date.now();
    const url = new URL(req.url, 'http://localhost');
    const isApi = url.pathname.startsWith('/api/');
    let status = 200;
    try {
      if (!isApi) {
        if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpError(405, 'wrong_method', 'That address only supports GET.');
        if (!(await sendStatic(webDir, url.pathname, res))) throw new HttpError(404, 'not_found', 'There is nothing at that address.');
        return;
      }
      if (token) checkToken(req);
      const found = router.find(req.method, url.pathname);
      if (found === 'wrong-method') throw new HttpError(405, 'wrong_method', `That address does not support ${req.method}.`);
      if (!found) throw new HttpError(404, 'not_found', 'There is nothing at that address.');
      let body = {};
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
        // A form on another website cannot send this header, so it cannot change the data.
        if (!(req.headers['content-type'] ?? '').startsWith('application/json')) throw new HttpError(415, 'not_json', 'Changes must be sent as JSON.');
        body = await readJson(req, found.handler.limit);
      }
      sendJson(res, 200, await found.handler.handler({ params: found.params, query: url.searchParams, body }));
    } catch (error) {
      const known = error instanceof HttpError;
      status = known ? error.status : 500;
      if (!known) log({ level: 'error', message: error.message, stack: error.stack });
      if (res.headersSent) { res.end(); return; }
      sendJson(res, status, { error: { code: known ? error.code : 'server_error', message: known ? error.message : 'Something went wrong on the server. Nothing was changed.', field: known ? error.field : undefined } });
    } finally {
      // One line per API call. No bodies are logged: they hold test results.
      if (isApi) log({ level: 'info', method: req.method, path: url.pathname, status, ms: Date.now() - started });
    }
  };
}
