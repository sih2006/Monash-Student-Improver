# ADR-0001: The improver is its own project

## Status

Accepted by the owner on 2 December 2026. It carries out option 4 of the tracker's ADR-0010, now rather than later.

## Context

The stats began inside the tracker, in their own folders, reading the tracker's data through one function. The owner decided to split them into two projects: they learn from their own code, and two smaller projects are easier to understand fully, and to show, than one big one.

## Options considered

1. **Keep one project with a clear boundary.** Least work, but one large codebase.
2. **Two projects, the improver reading the tracker's database file directly.** Simple, but it ties the improver to the tracker's tables, and a change there breaks it.
3. **Two projects, the improver reading one read-only address in the tracker (chosen).** The tracker adds `GET /api/improver/life`: the plan's start day and ticks, learned techniques, equipment, technique cues, the streak, and daily life (food, sleep, workouts, could-cut spending, WAM). The improver keeps its own database for test results.

## Decision

Option 3. The improver never writes to the tracker. The first time the tracker answers, the test results and old records it kept from before the split are copied here once (`legacy` in the answer).

## Consequences

- Two servers run side by side: the tracker on port 8080, the improver on 8090. Without the tracker the improver still rates stats from the tests alone and says so.
- A change to what the stats read is made in two places: the tracker's `lifeFor` and this project's `status.js` and `stats.js`.
- The shared look (colours, type, the four looks) is a copy of the tracker's stylesheets. A change to the look is made in both projects.
- Each project has its own tests and CI.
