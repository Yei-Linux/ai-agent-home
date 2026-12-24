# Roadmap — AI Agent House

Legend: `[x]` done, `[ ]` pending. Task numbers are ids: unique and stable from now on, so other documents can refer to them. The completed tasks at the bottom are history and have no ids. Difficulty: **Small** is a quick job or decision, **Medium** is a work session, **High** is several sessions and usually needs a brief and an OpenSpec change.

This is the long-term plan. The board with what is being done now is [`TASKS.md`](../TASKS.md).

How it works: a task lives in exactly one place. When you decide to start a task from this file, cut it from here and paste it into **To do** in `TASKS.md`. Finished tasks stay in `TASKS.md` under **Done**. The completed tasks listed at the bottom of this file are the history up to now.

## Where we are

The setup is complete: documentation, OpenSpec, skills, agents and a working scaffold (a Next.js "Hello World" page and an API health check, archived as `project-scaffold`). The next big steps are the first feature (the room) and improving the 3D characters.

## Lane A: the product (first feature)

The main path. Each step needs the one before it.

Order: 3 (change `room-with-agents`, done), then 28 (change `room-3d-scene`, which needs 19, 20, 38 and the models noted in 36), then 5. Task 36 is on the board.

5. [ ] After slice 1 of `docs/features/FEAT1-first-room.md`, write the brief of slice 2 (agents working together), which brings in the research capability of `docs/features/FEAT2-room-content-research.md`, and adapt FEAT2 into slices. · Difficulty: Medium

Decisions that wait for their moment. Do not decide them early.

6. [ ] Decide default providers for Content Research (Tavily and Jina Reader suggested). *(Decide before the first research slice.)* · Difficulty: Small
7. [ ] Decide whether skills are authored only as files or also from the UI. *(Decide when the first skill is authored.)* · Difficulty: Small
8. [ ] Decide whether to enable the React Compiler (stable; needs `babel-plugin-react-compiler` and `reactCompiler: true` in `next.config.ts`). *(Decide once the web app has real components.)* · Difficulty: Small
9. [ ] Decide the caching strategy: Cache Components (`use cache`, `cacheComponents`) or the default dynamic behavior. *(Decide in the first change that fetches data.)* · Difficulty: Small

## Lane B: the 3D characters (Blender)

Independent from app development, so it can be done at any time. See `.claude/skills/3d-asset-pipeline/references/blender-characters.md`. Do these in order.

10. [ ] Back up the 3D originals and the `.blend` files outside git (cloud drive or external disk), because git ignores them. Do this before the Blender scripts touch the `.blend` files. The Blender sources are the hardest to recreate. · Difficulty: Small
11. [ ] Write the Blender Python script that fixes the characters: move pivots to joints, rebuild the hierarchy (hand under arm, arm under torso), create one shared armature. · Difficulty: High
12. [ ] Fix the small issues found: `Lego_Gold` metallic value, eyes flush with the face. · Difficulty: Small
13. [ ] Remove or make optional the Greek-themed parts (laurel, sandals, gold belt) and decide the outfits from the design (hoodie, shirt, jeans, sneakers, headphones). · Difficulty: Medium
14. [ ] Create hair and accessory sets, including male hair, so agents can look different. · Difficulty: Medium
15. [ ] Write the Blender Python script that generates the base animations: `sit_typing`, `sit_idle`, `talk`, `stand_present`, `stand_idle`. · Difficulty: High
16. [ ] Run the scripts in Blender, review the animations visually and adjust by hand if needed. · Difficulty: Medium
17. [ ] Export the characters as GLB with the animations as named clips, and verify both share the same skeleton. · Difficulty: Small
18. [ ] Decide the common scale between characters and objects, and check that the seated pose fits the chair and desk. · Difficulty: Medium

## Lane C: the 3D scene (later)

The 3D room is the second change of slice 1 of `docs/features/FEAT1-first-room.md`. It starts after change `room-with-agents` is built. The art tasks can be done earlier, in parallel.

Tasks 24 to 27 are results of the build script (task 23). Check them after running it.

19. [ ] Decide the 3D approach: fixed camera vs free exploration, and the 2D fallback. · Difficulty: Small
20. [ ] Decide how the 3D scene connects to the Workspace (screen surfaces showing registered UI components). · Difficulty: Medium
38. [ ] Decide how to seat the static characters: A (standing), B (seated by code, proposed) or C (fix them in Blender first). · Difficulty: Small
21. [ ] Generate or provide the remaining objects: floor texture, city skyline image, and any missing items. · Difficulty: Small
22. [ ] Regenerate objects that came out wrong and check each against the design (desk needs two legs and rounded edges). · Difficulty: Medium
23. [ ] Write the asset build script (normalize size and origin, optimize, write to `apps/web/public/models/`) and a `pnpm assets:build` command. It is the first part of the change `room-3d-scene`. The tool is a decision for that change (proposed: glTF Transform). · Difficulty: Medium
24. [ ] Normalize every object GLB: real-world scale in meters, origin at the base, correct orientation. · Difficulty: Small
25. [ ] Reduce `arched-window.glb` (43 MB, about 20 times larger than the others). · Difficulty: Small
26. [ ] Compress all GLB files (Draco or meshopt, lighter textures) and set a size budget. · Difficulty: Small
27. [ ] Add named anchor nodes to seats and screens, and a named screen mesh to the monitors and wall display. · Difficulty: Medium
28. [ ] Create and build the change `room-3d-scene` (change 1B of FEAT1) from its section in `docs/features/FEAT1-first-room.md`. It needs change `room-with-agents`, the decisions 19, 20 and 38, the models noted in task 36, and the build script (23). · Difficulty: High

## Lane D: project housekeeping

Do these when convenient. Tasks 31 and 32 happen naturally during `first-room`.

29. [ ] Apply the pending updates from section 9 of `docs/features/FEAT2-room-content-research.md` to `docs/APP.md` (it still refers to `use-cases.md`, which no longer exists). · Difficulty: Small
30. [ ] Decide the language of OpenSpec artifacts (currently English) and confirm it in `config.yaml`. · Difficulty: Small
31. [ ] Verify the agent definitions work in Claude Code. Do it together with task 32. · Difficulty: Small
32. [ ] Test each skill and agent on a real task and adjust them (they were written without running them). · Difficulty: Medium
33. [ ] Turn this project into a reusable template repository (see section 9 of `docs/AI-WORKFLOW.md`). · Difficulty: Medium
34. [ ] Later, once there is more code: evaluate `deterministify` (CodelyTV/agent-harness) to turn conventions into automatic lint rules. First candidates from `node-api-practices`: a service must not import Fastify, and a module must not import another module's internal files (only its `index.ts`). · Difficulty: Medium
35. [ ] Decide the commit trailer format (the skill's format with the model and effort, or Claude Code's default). · Difficulty: Small
37. [ ] Update `docs/features/FEAT2-room-content-research.md` and section 8.5 of `docs/APP.md` with the YouTube room: media generation and video editing are later slices, and the voice is still undecided. Do it together with task 29. · Difficulty: Small

## Routine for every change

Not tasks, just the loop. The details are in `docs/AI-GUIDE.md`.

```
brief (if big) -> /openspec-propose -> review -> decide agents -> /openspec-apply-change
  -> verify -> /openspec-archive-change -> commit -> update the board (TASKS.md)
```

## Done (27)

<details>
<summary>Show the completed tasks</summary>

- [x] Create and build the change `room-with-agents` (3): the database, rooms owned by a user, three agents as data, a streaming chat with Claude and the 2D room page. Archived on 2026-12-24.
- [x] Write the product vision and architecture (`docs/APP.md`).
- [x] Fix the Markdown formatting of `docs/APP.md` (headings, tables, code blocks).
- [x] Write the first feature brief, Content Research (`docs/features/FEAT2-room-content-research.md`).
- [x] Initialize OpenSpec in the project (`openspec/`).
- [x] Fill `openspec/config.yaml` with project context and rules.
- [x] Choose the agent runtime. Decided: Vercel AI SDK with a thin custom runtime (Step, Tool, Provider, Artifact). Multi-provider with BYO keys.
- [x] Choose the real stack. Decided: TypeScript everywhere, Next.js + React Three Fiber for the web, a separate Node service for the backend, PostgreSQL, SSE first (Redis and WebSockets later), Python only for isolated workers. Auth and storage still open.
- [x] Save the reference design (`assets/design.webp`).
- [x] Write the object inventory with Artlist prompts and color palette (`docs/features/ROOM-3D-OBJECTS.md`).
- [x] Generate the object models in Artlist (`assets/models/`: structure, work-area, lounge-area, decor).
- [x] Create the base Lego-style characters, male and female (`assets/models/characters/`).
- [x] Review the character models.
- [x] Create the change `project-scaffold`: pnpm monorepo, `apps/web` (Next.js, hello world), `apps/api` (Node, health check route). Nothing else.
- [x] Implement `project-scaffold` (`/openspec-apply-change`). Done in the main session without the agents, because the change was small. The agents and skills are still untested (see the tasks about testing them).
- [x] Initialize a git repository (the project is not under version control yet).
- [x] Decided how to store large binaries: the originals in `assets/models/` and any `.blend` stay local and are git-ignored. Only the optimized models in `apps/web/public/models/` are committed. (Git LFS was considered and dropped.)
- [x] Add a `CLAUDE.md` with project conventions (`/init`).
- [x] Write `docs/APP-ARCHITECTURE.md` and `docs/AI-WORKFLOW.md`, and create the base agents in `.claude/agents/`.
- [x] Create the project skills in `.claude/skills/` and connect them to the agents.
- [x] Add the `git-commit` skill (adapted from CodelyTV/agent-harness) and the `design-patterns-solid` skill.
- [x] Add a `README.md` at the project root.
- [x] Improve the `node-api-practices` skill: module structure, what each file holds, example module, error contract and API conventions.
- [x] Review the improved `nextjs-react-practices` skill (draft written: feature-based structure, what each file holds, example feature) and adjust it.
- [x] Refine the `clean-code-typescript`, `security-baseline` and `testing-practices` skills so they complement the Node and Next.js skills (language-level rules, auth and web security, tests per layer).
- [x] Expand the `r3f-3d-scene` skill (structure, room layout, characters and animation, interaction, performance) and create the `3d-asset-pipeline` skill (normalization, optimization, manifest, Blender character rules).
- [x] Decide the open technical items of the first room: authentication and hosting are deferred (accounts are a later slice and everything runs locally), and the data access layer and migrations are settled in the design of change `room-with-agents`. See `docs/features/FEAT1-first-room.md`.

</details>
