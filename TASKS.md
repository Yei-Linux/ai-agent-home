# Tasks

The board. Three states: **To do**, **In progress**, **Done**. Edit this file by hand or ask Claude.

- Keep it short: only what is urgent or necessary now. The long-term plan and the full list of tasks are in [`docs/ROADMAP.md`](docs/ROADMAP.md).
- Work on at most 3 tasks at a time (In progress).
- Move a task between sections as its state changes, and mark it `[x]` when it is in Done.
- When To do runs low, pull the next task from the roadmap (cut it there, paste it here).
- The number of a task is its position: the finished tasks come first (in the order they were finished), then In progress, To do and the roadmap. The numbers are consecutive, with no gaps.
- To add or move a task, write `(new)` instead of its number, in the place where it belongs, and run `pnpm tasks:renumber`. `pnpm lint` fails if the numbers are not consecutive.
- Do not cite task numbers in other documents or in the text of a task: use the name of the task. The numbers change when a task is inserted.
- Difficulty: **Small** is a quick job or decision, **Medium** is a work session, **High** is several sessions and usually needs a brief and an OpenSpec change.

## To do

- [ ] Create and build the change `room-3d-scene` (change 1B of `docs/features/FEAT1-first-room.md`): the same room in 3D with three static Lego characters, starting with the asset build script, whose results are checked by the roadmap tasks that follow it. Its decisions are made: a fixed camera, screens that show a placeholder, characters seated by code, and the front and size of each model noted in `docs/features/ROOM-3D-OBJECTS.md`. (8) · Difficulty: High
- [ ] Create and build the change `room-walkthrough` (change 1C of `docs/features/FEAT1-first-room.md`): walk through the room in first person with collisions, a crosshair to select agents and screens, touch controls and comfort settings. It needs change `room-3d-scene` and the common scale between characters and objects. (9) · Difficulty: High
- [ ] After slice 1 is archived, write the brief of slice 2 (agents working together), which brings in the research capability and the web search of `docs/features/FEAT2-room-content-research.md`, and adapt FEAT2 into slices. (10) · Difficulty: Medium
- [ ] Make reading a conversation not write anything: `GET /api/rooms/:roomId/agents/:agentId/messages` creates an empty conversation row on the first read, because it uses find-or-create. Split it into a find that only reads. (11) · Difficulty: Small
- [ ] Close the DNS rebinding risk before the API is reachable by anyone else or accounts exist: a `Host` allowlist in the API and in the Next.js server, plus real authentication. See the Risks of the archived design of `room-with-agents`. (12) · Difficulty: Medium

## In progress

## Done

- [x] Note the front and the real size of each 3D model, for the manifest of the 3D room. They are in `docs/features/ROOM-3D-OBJECTS.md`, decided from preview sheets made with `tools/blender/`. (7) · Difficulty: Medium
- [x] Decide how to seat the static characters of the 3D room: seated by code (option B). The scene rotates each part at its joint when it loads, and no file is modified. The Blender scripts of the roadmap come later, for the animations. (6) · Difficulty: Small
- [x] Decide how the 3D scene connects to the Workspace: in the first change the screens are named surfaces that show a placeholder, so the Workspace can connect later without touching the scene. (5) · Difficulty: Medium
- [x] Decide the 3D approach: first-person free exploration, built in two changes. A fixed camera in `room-3d-scene`, then walking through the room in `room-walkthrough`. The 2D interface stays as the accessible alternative. (4) · Difficulty: Small
- [x] Create the change `room-with-agents` (change 1A of `docs/features/FEAT1-first-room.md`): a room page with three agents, a streaming chat with Claude, a PostgreSQL database and the 2D interface. Archived on 2026-12-24. (3) · Difficulty: High
- [x] Write the brief for `first-room`: `docs/features/FEAT1-first-room.md`, with the plan of slices and the two changes of slice 1. (2) · Difficulty: Medium
- [x] Create the change `api-prefix-and-env-config`: move the health check to `/api/health`, and give each app its own `.env` with its own `PORT`. Small scope: describe it in the command, no brief needed. (1) · Difficulty: Medium
