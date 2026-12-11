# Tasks — AI Agent House

Legend: `[x]` done, `[ ]` pending.

## A. Planning and documentation

1. [x] Write the product vision and architecture (`docs/APP.md`).
2. [x] Fix the Markdown formatting of `docs/APP.md` (headings, tables, code blocks).
3. [x] Write the first feature brief, Content Research (`docs/features/FEAT1-room-content-research.md`).
4. [x] Initialize OpenSpec in the project (`openspec/`).
5. [x] Fill `openspec/config.yaml` with project context and rules.
6. [ ] Apply the pending updates from section 9 of `docs/features/FEAT1-room-content-research.md` to `docs/APP.md` (it still refers to `use-cases.md`, which no longer exists).
7. [ ] Decide the language of OpenSpec artifacts (currently English) and confirm it in `config.yaml`.

## B. Technical decisions (use `/openspec-explore`)

8. [x] Choose the agent runtime. Decided: Vercel AI SDK with a thin custom runtime (Step, Tool, Provider, Artifact). Multi-provider with BYO keys.
9. [x] Choose the real stack. Decided: TypeScript everywhere, Next.js + React Three Fiber for the web, a separate Node service for the backend, PostgreSQL, SSE first (Redis and WebSockets later), Python only for isolated workers. Auth and storage still open.
10. [ ] Decide the 3D approach: fixed camera vs free exploration, and the 2D fallback.
11. [ ] Decide how the 3D scene connects to the Workspace (screen surfaces showing registered UI components).
12. [ ] Decide default providers for Content Research (Tavily and Jina Reader suggested).
13. [ ] Decide whether skills are authored only as files or also from the UI.

## C. 3D assets — objects

14. [x] Save the reference design (`assets/design.webp`).
15. [x] Write the object inventory with Artlist prompts and color palette (`docs/features/ROOM-3D-OBJECTS.md`).
16. [x] Generate the object models in Artlist (`assets/models/`: structure, work-area, lounge-area, decor).
17. [ ] Generate or provide the remaining objects: floor texture, city skyline image, and any missing items.
18. [ ] Regenerate objects that came out wrong and check each against the design (desk needs two legs and rounded edges).
19. [ ] Normalize every object GLB: real-world scale in meters, origin at the base, correct orientation.
20. [ ] Reduce `arched-window.glb` (43 MB, about 20 times larger than the others).
21. [ ] Compress all GLB files (Draco or meshopt, lighter textures) and set a size budget.
22. [ ] Add named anchor nodes to seats and screens, and a named screen mesh to the monitors and wall display.

## D. 3D assets — characters

23. [x] Create the base Lego-style characters, male and female (`assets/models/characters/`).
24. [x] Review the character models.
25. [ ] Write the Blender Python script that fixes the characters: move pivots to joints, rebuild the hierarchy (hand under arm, arm under torso), create one shared armature.
26. [ ] Fix the small issues found: `Lego_Gold` metallic value, eyes flush with the face.
27. [ ] Remove or make optional the Greek-themed parts (laurel, sandals, gold belt) and decide the outfits from the design (hoodie, shirt, jeans, sneakers, headphones).
28. [ ] Create hair and accessory sets, including male hair, so agents can look different.
29. [ ] Write the Blender Python script that generates the base animations: `sit_typing`, `sit_idle`, `talk`, `stand_present`, `stand_idle`.
30. [ ] Run the scripts in Blender, review the animations visually and adjust by hand if needed.
31. [ ] Export the characters as GLB with the animations as named clips, and verify both share the same skeleton.
32. [ ] Decide the common scale between characters and objects, and check that the seated pose fits the chair and desk.

## E. OpenSpec: changes

33. [x] Create the change `project-scaffold`: pnpm monorepo, `apps/web` (Next.js, hello world), `apps/api` (Node, health check route). Nothing else.
34. [ ] Next change, not created yet: `first-room`. Create it only after `project-scaffold` is done: auth, House and Room, then a minimal agent defined by data. Other changes (research, 3D scene, adapters) are planned in `docs/` and are created one at a time when their turn comes.

## F. Implementation

35. [ ] Review each change's artifacts before implementing (`/openspec-propose`, then `/openspec-update-change` if needed).
36. [x] Implement `project-scaffold` (`/openspec-apply-change`). Done in the main session without the agents, because the change was small. The agents and skills are still untested (see the tasks about testing them).
37. [ ] Archive each finished change so the specs in `openspec/specs/` are filled.
38. [ ] Continue with the next change (`first-room`), one change at a time.

## G. Project setup

39. [x] Initialize a git repository (the project is not under version control yet).
40. [x] Decided how to store large binaries: the originals in `assets/models/` and any `.blend` stay local and are git-ignored. Only the optimized models in `apps/web/public/models/` are committed. (Git LFS was considered and dropped.)
41. [x] Add a `CLAUDE.md` with project conventions (`/init`).
42. [x] Write `docs/APP-ARCHITECTURE.md` and `docs/AI-WORKFLOW.md`, and create the base agents in `.claude/agents/`.
43. [ ] Verify the agent definitions work in Claude Code (they were written without running them).
44. [ ] Decide the open technical items: API framework, authentication, storage, data access layer, hosting.
45. [ ] Turn this project into a reusable template repository (see section 9 of `docs/AI-WORKFLOW.md`).
46. [x] Create the project skills in `.claude/skills/` and connect them to the agents.
47. [ ] Test each skill and agent on a real task and adjust them (they were written without running them).
48. [x] Add the `git-commit` skill (adapted from CodelyTV/agent-harness) and the `design-patterns-solid` skill.
49. [ ] Later, once there is more code: evaluate `deterministify` (CodelyTV/agent-harness) to turn conventions into automatic lint rules. First candidates from `node-api-practices`: a service must not import Fastify, and a module must not import another module's internal files (only its `index.ts`).
50. [ ] Decide the commit trailer format (the skill's format with the model and effort, or Claude Code's default).
51. [x] Add a `README.md` at the project root.
52. [x] Improve the `node-api-practices` skill: module structure, what each file holds, example module, error contract and API conventions.
53. [x] Review the improved `nextjs-react-practices` skill (draft written: feature-based structure, what each file holds, example feature) and adjust it.
54. [ ] Decide whether to enable the React Compiler (stable; needs `babel-plugin-react-compiler` and `reactCompiler: true` in `next.config.ts`). Recommended once the web app has real components.
55. [ ] Decide the caching strategy: Cache Components (`use cache`, `cacheComponents`) or the default dynamic behavior. Decide it in the first change that fetches data.
56. [x] Refine the `clean-code-typescript`, `security-baseline` and `testing-practices` skills so they complement the Node and Next.js skills (language-level rules, auth and web security, tests per layer).
57. [ ] Back up the 3D originals and the `.blend` files outside git (cloud drive or external disk), because git ignores them. The Blender sources are the hard ones to recreate.
58. [ ] Write the asset build script (normalize size and origin, optimize, write to `apps/web/public/models/`) and a `pnpm assets:build` command. The tool is a decision for its change (proposed: glTF Transform).
59. [x] Expand the `r3f-3d-scene` skill (structure, room layout, characters and animation, interaction, performance) and create the `3d-asset-pipeline` skill (normalization, optimization, manifest, Blender character rules).
