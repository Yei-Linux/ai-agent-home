# Tasks

The board. Three states: **To do**, **In progress**, **Done**. Edit this file by hand or ask Claude.

- Keep it short: only what is urgent or necessary now. The long-term plan and the full list of tasks are in [`docs/ROADMAP.md`](docs/ROADMAP.md).
- Work on at most 3 tasks at a time (In progress).
- Move a task between sections as its state changes, and mark it `[x]` when it is in Done.
- When To do runs low, pull the next task from the roadmap (cut it there, paste it here).
- The number at the end of a task is its id. Ids are unique across this file and the roadmap.
- Difficulty: **Small** is a quick job or decision, **Medium** is a work session, **High** is several sessions and usually needs a brief and an OpenSpec change.

## To do

- [ ] Write the brief for `first-room` in `docs/features/FEAT2-first-room.md`, using `/openspec-explore`. It settles authentication, database and data access layer, and hosting, and decides if `first-room` splits into slices. (2) · Difficulty: Medium
- [ ] Build `first-room` from its brief: propose, review, decide agents, apply, archive. Auth, House and Room, then a minimal agent defined by data. Split it into slices if it is too big. (3) · Difficulty: High

## In progress


## Done

- [x] Create the change `api-prefix-and-env-config`: move the health check to `/api/health`, and give each app its own `.env` with its own `PORT`. Small scope: describe it in the command, no brief needed. (1) · Difficulty: Medium
