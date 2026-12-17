# Monash Student Improver

Stats from 1 to 99 for the body and the mind, the tests and short games that set them, and a see-through 3D figure that shows them. It is the second half of a pair:

- **The tracker** ([Everything-A-Monash-Malaysia-Student-Would-Need](https://github.com/sih2006/Everything-A-Monash-Malaysia-Student-Would-Need)) keeps the records: grades, budget, food, health and the training plan.
- **The improver** (this repository) turns those records into stats. It reads the tracker through one read-only address, `GET /api/improver/life`, and never writes to it.

## What it does

- **14 stats.** Body: strength, stamina, agility, vitality, core, flexibility. Mind: discipline, willpower, focus, knowledge, analysis, creativity, skills, wellbeing.
- **A rating from 1 to 99.** 1 is the very start, 99 is the best in the world. Each stat is made of its tests (counted 3 times) and parts of daily life from the tracker: food against its targets, sleep, steps, training ticks, study, meditation, could-cut spending and the WAM.
- **A stat check every 14 days**, starting on the training plan's Day 1 (set in the tracker).
- **Tests and games.** Body tests you record (push-ups, plank, sit and reach and more). Mind tests that run in the page: a word quiz, puzzles, now-or-later choices, a hold-back game, an ink-colour game, a list of uses, and the WHO-5 wellbeing check. They are built so the obvious answer is not always the right one.
- **A 3D figure** drawn with plain WebGL: a see-through body with each body stat joined to it by a line and a dot, and a camera that glides up to the brain for the mind stats.

## Run it

Needs Node 22.13 or newer. Nothing to install.

```sh
# 1. Start the tracker (in its own folder): node backend/src/server.js   -> http://127.0.0.1:8080
# 2. Start the improver (here):
node backend/src/server.js                                               # -> http://127.0.0.1:8090
```

Without the tracker the improver still works, from the tests alone, and says so on the page. Settings are in `.env.example`.

## Test it

```sh
cd backend && node --test     # 6 tests
cd web && node --test         # 5 tests
```

What is built, what is tested and what is still open: [docs/handoff/STATUS.md](docs/handoff/STATUS.md).

## How it is built

- `backend/src/` A small Node server with no packages. `stats.js` and `statsData.js` hold the rating rules; `status.js` puts the tests and the tracker's data together; `tracker.js` reads the tracker; `db.js` keeps the test results in its own SQLite file.
- `web/` Plain HTML, CSS and JavaScript modules, no build step. `figure.js` is the 3D figure, `runner.js` runs the mind tests, `view.js` draws the page.
- Your real data stays in `backend/data/` on your computer and is never committed.

The decision to make this a separate project is in [docs/adr/0001-split-from-tracker.md](docs/adr/0001-split-from-tracker.md). The project is built with an AI coding assistant.
