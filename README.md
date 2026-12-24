# AI Agent House

A virtual universe where every user owns a **House** of **Rooms**. Each Room is a working environment with specialized AI agents, tools, knowledge and interactive components, not just a chat window.

> **Status: first Room working.** The product, architecture and workflow are documented. The code has a Room with three agents (topic researcher, scriptwriter and media planner) that the user chats with, a PostgreSQL database and a 2D interface. The agents have no tools yet, and the 3D room is the next change.

## What it is

AI Agent House is not a chatbot with many agents. It is an extensible environment where agents and people work through specialized experiences. An agent can open a chessboard, run code, show a browser, analyze audio or present research, all inside a Room.

A Room is shown as a 3D space (a stylized, toy-like office) where agents sit at desks, work on screens and present on a wall display. The 3D scene is presentation only: the product works from the same state without it.

## Core concepts

| Concept | What it is |
|---|---|
| **House** | The user's personal space. It holds and organizes Rooms. |
| **Room** | An isolated working environment for one interest, job or goal. |
| **Agent** | A specialized AI worker. It is configuration over one generic runtime. |
| **Capability** | A reusable package of tools, UI components, data models and events. |
| **Tool** | A single action an agent can run, with validated inputs and outputs. |
| **Workspace** | The visual area where users and agents use interactive components. |

## Principles

1. **Beyond chat.** Agents perform actions, not only text.
2. **Interactive experiences.** Each Room has interfaces suited to its purpose.
3. **Extensible.** New domains arrive as capabilities, without changing the Core.
4. **Personal.** Each user builds their own environment.
5. **Autonomous over time.** Agents eventually work proactively within their Rooms.

## Tech stack

| Area | Choice |
|---|---|
| Language | TypeScript everywhere |
| Web | Next.js, React Three Fiber for the 3D scene |
| Backend | A separate Node service |
| Agent runtime | Vercel AI SDK with a thin custom runtime (Step, Tool, Provider, Artifact) |
| Model providers | Multi-provider, users bring their own keys |
| Database | PostgreSQL, with Drizzle ORM |
| Streaming | Server-Sent Events first |
| Repository | pnpm workspaces monorepo |

Open decisions: API framework, authentication, object storage and hosting. See [`docs/APP-ARCHITECTURE.md`](docs/APP-ARCHITECTURE.md).

## Architecture

```mermaid
flowchart LR
    User([User]) --> Web
    subgraph Web["apps/web (Next.js)"]
        UI[House and Room UI]
        Scene[3D scene]
        Workspace[Workspace components]
    end
    subgraph Api["apps/api (Node)"]
        Core[Core]
        Runtime[Agent runtime]
        Jobs[Long-running jobs]
    end
    Web -- HTTP and SSE --> Api
    Core --> DB[(PostgreSQL)]
    Runtime --> LLM[Model providers]
    Runtime --> Tools[Tool providers]
```

The Core stays domain-independent. Chess, research or development behavior arrives as capabilities.

## Repository layout

```
ai-agent-home/
  apps/
    web/                Next.js app (home page and the room page)
    api/                Node service (rooms, agents, chat and the health check)
  docs/                 product, architecture and workflow documentation
    features/           feature briefs and the 3D object inventory
  openspec/             specs and changes (spec-driven development)
  assets/               design reference and 3D models (GLB)
  .claude/
    agents/             base agents: api, web, reviewer, tester
    skills/             project skills and conventions
  CLAUDE.md             project instructions for Claude Code
  TASKS.md              the board: To do, In progress, Done
```

`apps/web` (Next.js) and `apps/api` (Node, Fastify) are the two apps. `packages/shared` will be added when two apps first need to share something.

## How we build

The project follows **spec-driven development** with [OpenSpec](https://github.com/Fission-AI/OpenSpec) and Claude Code.

```
explore -> propose -> review -> apply -> verify -> archive
```

- Every functional change goes through OpenSpec: a proposal, specs, a design with the decisions, and tasks.
- Changes are kept small enough to review in one sitting.
- Decisions are written to files, because a conversation is lost when the context is compacted.

### Agents and skills

| Agent | Role |
|---|---|
| `api-developer` | Backend, database and agent runtime |
| `web-developer` | Next.js UI and the 3D scene |
| `code-reviewer` | Read-only review against the specs and conventions |
| `tester` | Tests mapped to the specs' scenarios |

Skills cover clean TypeScript, design principles and patterns, Node API practices, Next.js and React, the 3D scene, testing, security and commits. They live in [`.claude/skills/`](.claude/skills/).

Details: [`docs/AI-WORKFLOW.md`](docs/AI-WORKFLOW.md).

## Documentation

| Document | Contents |
|---|---|
| [`docs/APP.md`](docs/APP.md) | Product vision, domain model, capability catalog, MVP phases |
| [`docs/APP-ARCHITECTURE.md`](docs/APP-ARCHITECTURE.md) | Technical decisions, alternatives, repo layout, open decisions |
| [`docs/AI-WORKFLOW.md`](docs/AI-WORKFLOW.md) | How to work with AI agents, reusable as a template |
| [`docs/AI-GUIDE.md`](docs/AI-GUIDE.md) | Short guide: commands, skills, agents and the OpenSpec flow per feature |
| [`docs/features/FEAT1-first-room.md`](docs/features/FEAT1-first-room.md) | First feature: the YouTube room with three agents, in 2D and in 3D, and the plan of slices |
| [`docs/features/FEAT2-room-content-research.md`](docs/features/FEAT2-room-content-research.md) | Second feature: the research capability, with search, scraping and an LLM |
| [`docs/features/ROOM-3D-OBJECTS.md`](docs/features/ROOM-3D-OBJECTS.md) | 3D object inventory, generation prompts and color palette |
| [`TASKS.md`](TASKS.md) | The board: what is to do, in progress and done |
| [`docs/ROADMAP.md`](docs/ROADMAP.md) | The long-term plan and the full task list |

## Roadmap

The MVP is built in phases, each validating that the architecture supports a very different experience without changing the Core.

1. House and Rooms
2. Interactive Workspace
3. Chess capability
4. Development capability
5. Research and History capability
6. Extensibility ecosystem
7. Autonomous agents

Full detail in [`docs/APP.md`](docs/APP.md). The project skeleton (`project-scaffold`) and the first Room with three agents (`room-with-agents`) are in place. The next change is `room-3d-scene`, the 3D room.

## Getting started

Requirements: Node 22 and pnpm 9 (`.nvmrc` and `packageManager` pin them).

```
pnpm install        # install every app
pnpm dev            # start the web app and the API
```

| App | URL |
|---|---|
| Web | http://localhost:3000 |
| API health check | http://localhost:3001/api/health |

### Settings

Each app reads its own optional settings file. Copy the example next to it to change a value:

| App | Settings file (ignored by git) | Example (committed) | Setting | Default |
|---|---|---|---|---|
| API | `apps/api/.env` | `apps/api/.env.example` | `PORT` | `3001` |
| API | `apps/api/.env` | `apps/api/.env.example` | `DATABASE_URL` | none, **required** |
| API | `apps/api/.env` | `apps/api/.env.example` | `ANTHROPIC_API_KEY` | none, **required**, a secret |
| Web | `apps/web/.env.local` | `apps/web/.env.example` | `WEB_PORT` | `3000` |
| Web | `apps/web/.env.local` | `apps/web/.env.example` | `API_URL` | `http://localhost:3001` |

```
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

- A value set in the shell wins over the file, for example `PORT=4000 pnpm --filter @ai-agent-house/api dev`.
- The ports are independent: changing one app's port never moves the other, and a `PORT` set in the shell moves only the API.
- Next.js cannot read `PORT` from a `.env` file, which is why the web app has its own `WEB_PORT`.
- An invalid value stops the app with an error that names the setting.
- The API does not start without `DATABASE_URL` (a `postgres://` address) and `ANTHROPIC_API_KEY`. The error names the setting and never shows its value. The example file holds the development-only database address and an empty key.
- `ANTHROPIC_API_KEY` is a secret. The simplest way is to keep it in your shell, which wins over the file. If you write it in `apps/api/.env`, git ignores that file. Only the API reads it, and the web app never receives it.
- The web app forwards `/api/*` to `API_URL`, and its server reads the API there too. `API_URL` must be an `http` or `https` address, or the web app does not start. For a production build, set the same `API_URL` for `next build` and for `next start`: the forward is fixed at build time, while the server reads the address on each request.
- Restart `pnpm dev` after changing a settings file.
- Always start the apps with `pnpm`, so the right tools are on the path.

### Database

The API stores rooms, agents and conversations in PostgreSQL. A container for development is defined in `compose.yaml`; it needs Docker Desktop running. The data lives in a named Docker volume, and the port is published on `127.0.0.1` only. Port `5432` must be free on your machine.

| Command | What it does |
|---|---|
| `pnpm db:up` | Starts the database and waits until it accepts connections. Safe to run when it is already running. |
| `pnpm db:down` | Stops the database and keeps its data. |
| `pnpm db:destroy` | Stops the database and **deletes its data**. |
| `pnpm db:migrate` | Applies the pending migrations. Running it again changes nothing. |
| `pnpm db:seed` | Creates the YouTube Room and its three agents from the files in `apps/api/agents/youtube-room/`. Safe to run again. |
| `pnpm db:generate` | Creates a migration file from changes in `apps/api/src/db/schema.ts`. Run it when you change the schema, and commit the new file in `apps/api/drizzle/`. |

`db:migrate` and `db:seed` need only `DATABASE_URL` (the shell or `apps/api/.env`), not the model key. Never edit the schema by hand: every change is a migration file.

First-time setup, in order:

```
cp apps/api/.env.example apps/api/.env        # then set ANTHROPIC_API_KEY, or keep it in your shell
pnpm install
pnpm db:up
pnpm db:migrate
pnpm db:seed
pnpm dev
```

#### The seed

Rooms and agents are created only by `pnpm db:seed`, never by a migration or by starting the API. The Room belongs to the fixed local user. Each agent is two files in `apps/api/agents/youtube-room/`: `<key>.json` (name, role, position and model) and `<key>.md` (its instructions), and `room.json` names the Room.

- Running the seed again creates no duplicates. Rooms are matched by their key and agents by their key inside the Room.
- Re-seeding **replaces** the stored name, role, instructions and model of each agent defined in the files, so the files are the source of truth for seeded agents. Edit the file and seed again, not the database. The conversations and messages already saved are kept.
- Agents that are not in the files are never changed or deleted.
- To add an agent, add its `.json` and `.md` files and run `pnpm db:seed`. No code changes.
- A malformed file stops the seed with an error that names the file and the field, and nothing is written.

`pnpm dev` does not start the database, so start Docker and run `pnpm db:up` first. The tests do not need Docker: they run the same migrations on an in-process database.

Checks, all run from the repository root:

```
pnpm test           # tests of every app
pnpm lint           # ESLint
pnpm typecheck      # TypeScript, no emit
pnpm format:check   # Prettier check
pnpm format         # Prettier, rewrite files
```

## Working with AI agents

Read [`CLAUDE.md`](CLAUDE.md) first. It holds the project rules, the source-of-truth documents and the workflow. Keep its rules short and move detail into `docs/`.

## License

Not chosen yet.
