# CLAUDE.md

Guidance for Claude Code in this repository.

## Project

The improver: stats from 1 to 99, tests and mind games, and a 3D figure, for one Monash University Malaysia student. It is the second half of a pair; the tracker (Everything-A-Monash-Malaysia-Student-Would-Need) keeps the records. The improver reads the tracker only through `GET /api/improver/life` and never writes to it.

Start every session by reading [docs/handoff/STATUS.md](docs/handoff/STATUS.md), and update it at the end of every piece of work.

## Rules

- No AI stamps: no "written by" lines in documents, no AI co-author line in commits, no "generated with" line in pull requests.
- The repository is public. The user's real data lives only in `backend/data/`; tests, examples and documents use made-up numbers. Keep the user's body notes out of the code and the docs.
- Write simple English, about B2 level, with no em dashes.
- Never create images. The 3D figure is drawn in code (plain WebGL in `web/js/figure.js`); that is the only kind of picture allowed, and never mascots or other art.
- No packages and no build step without a decision record.
- The user owns every decision and sets every target. Decisions taken without the user are marked Proposed.
- The wellbeing stat never gets a target or a push.
- Commit with paths (`git commit -m "..." -- paths`). Push feature branches after checking the diff for private data; pull requests and merges need the user's go-ahead.
- Run `cd backend && node --test` and `cd web && node --test` before committing.
