# Tasks

The board. Three states: **To do**, **In progress**, **Done**. Edit this file by hand or ask Claude.

- Keep it short: only what is urgent or necessary now. The long-term plan and the full list of tasks are in [`docs/ROADMAP.md`](docs/ROADMAP.md).
- Work on at most 3 tasks at a time (In progress).
- Move a task between sections as its state changes, and mark it `[x]` when it is in Done.
- When To do runs low, pull the next task from the roadmap (cut it there, paste it here).
- The number at the end of a task is its id. Ids are unique across this file and the roadmap.
- Difficulty: **Small** is a quick job or decision, **Medium** is a work session, **High** is several sessions and usually needs a brief and an OpenSpec change.

## To do

- [ ] After slice 1 is archived, write the brief of slice 2 (agents working together), which brings in the research capability and the web search of `docs/features/FEAT2-room-content-research.md`, and adapt FEAT2 into slices. (5) · Difficulty: Medium
- [ ] Decide the 3D approach: fixed camera (proposed) vs free exploration, and the 2D fallback. Needed by change `room-3d-scene`. (6) · Difficulty: Small
- [ ] Decide how the 3D scene connects to the Workspace (screen surfaces showing registered UI components). In slice 1 only the selection exists. Needed by change `room-3d-scene`. (7) · Difficulty: Medium
- [ ] Create and build the change `room-3d-scene` (change 1B of `docs/features/FEAT1-first-room.md`): the same room in 3D with three static Lego characters, starting with the asset build script (roadmap task 28, whose results are tasks 29 to 32). It needs the decisions 6, 7 and 10 and the models noted in task 9. (8) · Difficulty: High
- [ ] Look at each 3D model and note its front and its real size in meters, for the manifest of the 3D room (see section 8 of `docs/features/FEAT1-first-room.md`). (9) · Difficulty: Medium
- [ ] Decide how to seat the static characters of the 3D room: A (standing next to the desk), B (seated by code, rotating each part at its joint, proposed) or C (fix them in Blender first). Needed by change `room-3d-scene`. (10) · Difficulty: Small
- [ ] Make reading a conversation not write anything: `GET /api/rooms/:roomId/agents/:agentId/messages` creates an empty conversation row on the first read, because it uses find-or-create. Split it into a find that only reads. (11) · Difficulty: Small
- [ ] Close the DNS rebinding risk before the API is reachable by anyone else or accounts exist: a `Host` allowlist in the API and in the Next.js server, plus real authentication. See the Risks of the archived design of `room-with-agents`. (12) · Difficulty: Medium

## In progress

## Done

- [x] Create the change `room-with-agents` (change 1A of `docs/features/FEAT1-first-room.md`): a room page with three agents, a streaming chat with Claude, a PostgreSQL database and the 2D interface. Archived on 2026-12-24. (3) · Difficulty: High
- [x] Write the brief for `first-room`: `docs/features/FEAT1-first-room.md`, with the plan of slices and the two changes of slice 1. (2) · Difficulty: Medium
- [x] Create the change `api-prefix-and-env-config`: move the health check to `/api/health`, and give each app its own `.env` with its own `PORT`. Small scope: describe it in the command, no brief needed. (1) · Difficulty: Medium
