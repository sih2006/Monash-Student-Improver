# Build status

What is built, what is tested, and what is still open. Read it first, and update it at the end of every piece of work.

**Last updated:** 17 December 2026.

## In one paragraph

The improver was split from the tracker on 2 December 2026 ([ADR-0001](../adr/0001-split-from-tracker.md)). It runs on a laptop at <http://127.0.0.1:8090>, next to the tracker at port 8080. On its first start it copied the old test results and best scores from the tracker once, and the stats came out the same as before the split. 11 automated tests pass. Nothing is online yet.

## What is built

| Part | Where | Tests |
|---|---|---|
| Rating rules: 14 stats from 1 to 99, levels and titles, a stat check every 14 days | `backend/src/stats.js`, `statsData.js` | `backend/test/stats.test.js` |
| Putting tests and the tracker's data together | `backend/src/status.js` | Through the API tests |
| Reading the tracker (`GET /api/improver/life`, 5 second time limit, works without it) | `backend/src/tracker.js` | API tests with a fake tracker |
| Test results and settings in SQLite, a one-time copy of the old data | `backend/src/db.js`, `store.js`, `api.js` | `backend/test/api.test.js` |
| The page: stats, last results, tests to record, mind games | `web/js/view.js`, `stats.js`, `runner.js` | `web/test/stats.test.js` |
| The 3D figure (plain WebGL, front view only, labels joined by a line and a dot) | `web/js/figure.js` | `web/test/figure.test.js` for the label layout; the drawing is checked by eye |

## How to run and check it

```
node backend/src/server.js       start it, then open http://127.0.0.1:8090
cd backend && node --test        6 tests
cd web && node --test            5 tests
```

Start the tracker first for the full stats. Without it the page still works from the tests alone and says the tracker could not be reached.

## Not tested yet

| Thing | Why |
|---|---|
| CI on GitHub | The workflow is in `.github/workflows/ci.yml`; check it on the first pull request |
| The 3D figure on a phone or a weak graphics card | Only checked in Chrome on the laptop |

## Waiting for the owner

| # | What | Why it waits |
|---|---|---|
| 1 | A drawing of the figure | The owner said they will draw the body; the 3D figure will then be rebuilt from it |
| 2 | Which languages, if any | The tracker's Settings has a language choice in mind, but the apps are English only for now |

## Where to go next

- The rules for working here: [CLAUDE.md](../../CLAUDE.md)
- Why this is a separate project: [ADR-0001](../adr/0001-split-from-tracker.md)
- The tracker's own status: [STATUS.md in the tracker](https://github.com/sih2006/Everything-A-Monash-Malaysia-Student-Would-Need/blob/feat/health-system/docs/handoff/STATUS.md)
