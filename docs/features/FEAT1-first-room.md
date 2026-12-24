# Feature 1: First room, the YouTube content room

Status: Change 1A (`room-with-agents`) is built and archived. Change 1B (`room-3d-scene`) is not started, and change 1C (`room-walkthrough`) comes after it.
Written from an exploration session. Items marked "proposed" are defaults that still need confirming in the design of the change that uses them.

## 1. Goal

Build the first working Room: a room dedicated to creating YouTube content, with three agents the user talks to, shown as a 2D interface and as a 3D room like `assets/design.webp`.

It validates the central idea of the product: a Room is a working environment with specialized agents, not a chat with custom instructions (`APP.md` section 2.2). It is Phase 1 of the MVP (`APP.md` section 13), narrowed to one room. The House, which groups several rooms, comes last.

## 2. The vision: the YouTube room

Four agents pass work to each other, once a week per video:

```
[1 Topic researcher]  [2 Scriptwriter]    [3 Media generator]  [4 Editor]
 proposes topics       researches the      generates what       joins script
 for the week          chosen topic and    each segment of      and media and
                       writes the script   the timeline needs   edits one video
                       and the timeline
       |                    |                    |                  |
       v                    v                    v                  v
  list of topics  -->  script with      -->  images and clips --> final video
  (the user picks)     timeline
```

Each arrow is a typed artifact (the `Artifact` interface of [FEAT2](FEAT2-room-content-research.md)): a list of topics, a script with a timeline, the generated media, the final video.

Slice 1 has only the first three agents as text agents (the third one plans the media as prompts and does not generate it). Generating media and editing the video need external tools and come in later slices.

### Relation to FEAT2

[FEAT2](FEAT2-room-content-research.md) stays as the design of the **research capability**: web search, scraping, sources and the `ResearchBrief`. It is used by the topic researcher and the scriptwriter in later slices. Its scope note ("video editing and voice are out of scope") is superseded by this vision, where media generation and editing are later slices. FEAT2 needs a short note about that (see the roadmap).

## 3. Decisions made

- **A room with several agents (option b):** the user talks to the agent they pick. The agents do not yet work together.
- **Three agents in slice 1:** topic researcher, scriptwriter and media planner, all text only.
- **The handoff between agents is manual** in slice 1. The user sends the result to the next agent.
- **The script has a fixed structure** (segments with time, text and kind of media), so later agents can read it without reinterpreting it.
- **One local user, no login.** A seam keeps accounts easy to add: the data stores who owns each room, and access checks use "the current user", which returns a fixed local user for now.
- **Claude is the only model provider in slice 1.** An agent stores its model as provider plus model, so adding GPT or Gemini later is a data change and a new key.
- **The 3D room is part of slice 1**, in two changes: a static scene with a fixed camera (1B), and then walking through it in first person (1C). Characters are static for now.
- **Order of the whole feature:** the room with agents, then accounts, then the House.

## 4. Slices

| Slice | What | Notes |
|---|---|---|
| **1** | **Room with three agents** | Three changes: 1A (backend and 2D), 1B (the 3D room with a fixed camera) and 1C (walking through it in first person). Detailed below |
| 2 | Agents working together | A first workflow where the output of one agent feeds the next. The research capability of FEAT2 arrives here |
| 3 | Accounts | Sign up, login, rooms owned by each user, isolation enforced |
| 4 | House | A place that lists and creates several rooms |

Later and not yet planned: media generation, video editing, voice (not discussed yet), topic research on a weekly schedule, a model selector in the interface, per-user API keys, and animated characters.

Write the brief of the next slice only after the previous one is archived.

## 5. Slice 1, change 1A: the room with agents

Change name: `room-with-agents`

### Goal
A room page where the user sees three agents and chats with each one, with the answer streaming in and the conversation kept.

### Scope
- A PostgreSQL database for development, in a Docker container, with migrations written with Drizzle (see the decisions below).
- A Room, owned by the fixed local user, with the access seam described above.
- `AgentDefinition` as data, with the fields this slice needs: id, room, name, role, instructions and model (provider plus model). Limits come with later work.
- Three agents created from data: topic researcher, scriptwriter and media planner. Their instructions are written as files in the repository and a seed command stores them in the database.
- Conversations and messages saved per agent and per room.
- A chat route that streams the answer, using the AI SDK with Claude. The key is the variable `ANTHROPIC_API_KEY`, read by the API only, and it never reaches the browser.
- The browser reaches the API through the web app: Next.js forwards `/api/*` to the API, so the browser sees one origin and no CORS is needed.
- The 2D interface: a room page with an agent list (name, role, status) and the chat of the selected agent.
- The script structure described in the scriptwriter's instructions, as in section 7.

### Out of scope
Accounts and login, the House, the 3D room, tools such as web search and scraping, automatic handoff between agents, a model selector, per-user keys, scheduled work, media generation, video editing, voice and knowledge management.

### Done when
- `pnpm dev` starts the apps, and the room page shows the three agents.
- The user can chat with each agent, and the answer appears as it is generated.
- Reloading the page keeps each conversation.
- Access checks use "the current user", and a test shows that a room of another owner is not reachable.
- The API refuses to start without `ANTHROPIC_API_KEY`, with an error that names the variable and never prints its value, and the key is never sent to the browser.
- Tests, lint and type check pass.

### Skills to follow
`node-api-practices`, `nextjs-react-practices`, `clean-code-typescript`, `design-patterns-solid`, `security-baseline`, `testing-practices`.

### Agents
Proposed: `api-developer` for the API work, `web-developer` for the interface, and `code-reviewer` before archiving, because of the key handling and the access checks. The database setup and the integration stay in the main session. This is a good first real use of the agents.

### Decisions

Settled before proposing the change. The design of the change records each one with its alternatives and checks the details marked "verify".

| Question | Decision | Notes |
|---|---|---|
| ORM and migrations | **Drizzle ORM** with `drizzle-kit` | The schema is written in TypeScript and migrations are SQL files. A repository interface wraps it. Free and open source. Verify the current license and versions. Alternatives: Prisma, Kysely |
| How the streaming reaches the browser | **The AI SDK helpers**: `streamText` in the API and `useChat` in the web app | Matches the runtime choice, and a provider change does not touch the interface. Alternative: a plain event stream of our own |
| How the three agents are created | **Definition files in the repository** and an explicit seed command (`pnpm db:seed`) that stores them in the database | Migrations hold only the schema |
| Where the agents' instructions live | **Authored as files, run from the database** | Users will create agents later, and those live only in the database. The database is the source at runtime from the start |
| Styling | **CSS Modules** with the palette of the room (`ROOM-3D-OBJECTS.md`) | Built into Next.js, no new dependency |
| The model key | **`ANTHROPIC_API_KEY`**, required when the API starts | It is the name the Claude provider of the AI SDK reads by default. The error names the variable and never prints its value. Tests pass the configuration as a parameter, so they do not need it |
| How the browser reaches the API | **Next.js forwards `/api/*` to the API** | Same origin for the browser, and simpler cookies when accounts arrive. Verify that the forwarding does not buffer the streaming. If it does, use CORS with a list of allowed origins |

Still left for the design of the change: the table and column design, the exact shape of the messages stored, the name of the database variable (`DATABASE_URL`) and how the container is started, and the versions of every new dependency.

## 6. Slice 1, change 1B: the 3D room

Change name: `room-3d-scene`

### Goal
Show the same room in 3D, like `assets/design.webp`, with the three agents as static Lego characters at their desks. Clicking an agent selects it, as in the 2D interface.

### Scope
- The asset build script (glTF Transform): normalize, optimize, write to `apps/web/public/models/`, and the manifest. See the `3d-asset-pipeline` skill.
- The room layout as data: three workstations, wall display, sofa, coffee table, lamp, shelves, window, sign and speaker.
- The scene with a fixed camera, an overview like the reference image. The floor is a plain color and the city behind the window a simple background.
- Three static characters, one per agent. Appearance (shirt color, hair) is configuration, and the Greek parts are hidden.
- A click on a character or its desk selects the agent in the same state the 2D interface uses.
- The 2D interface stays as the accessible alternative, and the page works without WebGL.

### Out of scope
Animations, a free camera and walking (change 1C), Workspace components on the screens (they show a placeholder), baked lighting, the floor texture and the city image, and sound.

### Done when
- The room renders with the objects and the three characters placed like the reference image.
- A click selects the agent, and its chat opens.
- Without WebGL, the 2D interface shows the same information.
- The draw calls and triangle count are measured and recorded.
- The pure logic (layout and appearance) has tests. Lint and type check pass.

### Skills to follow
`r3f-3d-scene`, `3d-asset-pipeline`, `nextjs-react-practices`, `clean-code-typescript`, `testing-practices`.

### Agents
Proposed: `web-developer` for the scene. The asset script and the integration stay in the main session.

### Open questions
- How to seat the static characters. A: standing next to the desk. B: seated by code, rotating each part at its joint (proposed, it matches how a Lego figure sits and works with the current files). C: fix the characters in Blender first.
- The camera is decided: fixed in this change, and first-person walking in change 1C.
- How the scene connects to the Workspace. In this slice only the selection exists.
- The front and the real size of each model, needed by the manifest.
- Draco or meshopt compression.
- Adding `three`, `@react-three/fiber` (v9 for React 19) and `@react-three/drei`, recorded in the design.

### Change 1C: walking through the room

Change name: `room-walkthrough` (proposed). It starts after change 1B is archived.

**Goal.** Walk through the whole office in first person, like a video game, and talk to an agent by pointing at it.

**Scope**
- A first-person camera at eye height (about 1.6 m), moved with the keyboard (WASD) and the mouse, and with a joystick on touch screens.
- Collisions with the walls and the furniture, from simple boxes built from the real size of each model, with no physics library.
- A crosshair at the center: pointing at an agent or a screen and clicking, or pressing a key when close, selects the agent and opens its chat. The pointer is released while the chat is open.
- The rest of the room built in code (the other walls, the ceiling and a door), with simple indoor lighting.
- Comfort settings: a slow walking speed (about 1.4 m/s), a moderate field of view, no head bob by default, and respect for reduced motion.
- The 2D interface stays as the full accessible alternative, and as the fallback without WebGL.

**Out of scope.** Animations, Workspace components on the screens (they show a placeholder), running and jumping, sound, and more than one person in the room.

**Done when**
- The whole room can be walked without crossing a wall or a piece of furniture.
- Pointing at an agent and clicking, or pressing the key when close, opens its chat.
- It can be used on a phone-sized screen with the touch joystick.
- The draw calls and triangle count are measured and recorded.
- The movement and collision logic is made of pure functions with tests. Lint and type check pass.

**Depends on.** Change 1B, the notes of each model with its real size, and the common scale between characters and objects.

**Skills and agents.** `r3f-3d-scene`, `nextjs-react-practices`, `clean-code-typescript` and `testing-practices`. Proposed agent: `web-developer`.

**Open questions**
- Whether the walk starts from the overview with a button, or is the default view.
- The interaction key and the distance at which an agent can be reached.
- How the collision boxes are built from the manifest, and how the touch joystick works.

## 7. The script structure

The scriptwriter's output, illustrative:

```
Script {
  topic
  segments: [ { start, end, text, mediaKind: "image" | "video" } ]
}
```

The media planner adds a prompt to each segment:

```
MediaPlan {
  items: [ { segment, prompt } ]
}
```

## 8. What the user prepares for change 1B

These are art tasks and decisions. They are independent of the code, so they can be done while change 1A is built. These are tasks of the board and of the roadmap.

| What | Needed? |
|---|---|
| Look at each model and note its front and its real size in meters | **Yes** |
| Decide how to seat the characters | Yes |
| Decide the link to the Workspace (the camera is decided) | Yes |
| Decide the common scale between characters and objects | For change 1C |
| Back up the originals and the `.blend` files | Recommended |
| Regenerate what came out wrong, such as the desk with two legs | Only if it is still wrong |
| Floor texture and city image | No, a plain color is used at first |
| Remove the Greek parts and give the male character hair | No, the parts can be hidden by code |
| Fix pivots and hierarchy in Blender | Only for option C |

## 9. Risks and notes

- The 3D change depends on the user's art tasks. If they are late, 1B waits and 1A is not affected.
- Media generation and video editing need providers, cost control, file storage and background jobs. They are not designed here.
- Without accounts there is one local user. The seam makes accounts an addition and not a rewrite, but it must be respected from the first query.
- The model key is a secret. It stays in the API's `.env`, is validated at startup and never reaches the client.
