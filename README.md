# AI Agent House

A virtual universe where every user owns a **House** of **Rooms**. Each Room is a working environment with specialized AI agents, tools, knowledge and interactive components, not just a chat window.

> **Status: early scaffold.** The product, architecture and workflow are documented. The code is a minimal skeleton: a Next.js "Hello World" page and a Node API with a health check. The next step is the `first-room` change.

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
| Database | PostgreSQL |
| Streaming | Server-Sent Events first |
| Repository | pnpm workspaces monorepo |

Open decisions: API framework, authentication, object storage, data access layer and hosting. See [`docs/APP-ARCHITECTURE.md`](docs/APP-ARCHITECTURE.md).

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
    web/                Next.js app (Hello World page)
    api/                Node service (GET /api/health)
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

Full detail in [`docs/APP.md`](docs/APP.md). The project skeleton (`project-scaffold`) is in place: a pnpm monorepo with a Next.js hello world page and a Node service with a health check route. The next change is `first-room`.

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
| Web | `apps/web/.env.local` | `apps/web/.env.example` | `WEB_PORT` | `3000` |

```
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

- A value set in the shell wins over the file, for example `PORT=4000 pnpm --filter @ai-agent-house/api dev`.
- The ports are independent: changing one app's port never moves the other, and a `PORT` set in the shell moves only the API.
- Next.js cannot read `PORT` from a `.env` file, which is why the web app has its own `WEB_PORT`.
- An invalid value stops the app with an error that names the setting.
- Restart `pnpm dev` after changing a settings file.
- Always start the apps with `pnpm`, so the right tools are on the path.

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
