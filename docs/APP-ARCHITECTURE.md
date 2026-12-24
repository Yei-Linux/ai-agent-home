# App Architecture

Status: Decided at a high level. Details are recorded in OpenSpec changes as they are built.

This document records the **technical** decisions and the structure of the system. For the product vision and the domain model (House, Room, Agent, Capability, Tool), see `APP.md`.

## 1. Decisions

| Area | Decision | Why |
|---|---|---|
| Language | TypeScript everywhere | One language across web and backend. Contracts (schemas for UI components, events and actions) are written once and shared. |
| Agent runtime | Vercel AI SDK plus a thin custom runtime | Multi-provider by design. Fits the Step, Tool, Provider and Artifact model from `features/FEAT2-room-content-research.md`. |
| Model providers | Multi-provider, users bring their own keys | No lock-in. Switching a provider is a configuration change. |
| Web | Next.js, React Three Fiber for the 3D scene | React stack, one place for UI and 3D. |
| Backend | A separate Node service | Deep research and background agents run for minutes. A normal long-running process avoids serverless time limits. |
| Database | PostgreSQL | Relational data (users, houses, rooms, agents), JSON where needed. |
| Data access | Drizzle ORM (`~0.45`) with the `pg` driver; plain SQL migrations in `apps/api/drizzle/` | Schema in TypeScript with typed queries, and migrations that are readable SQL files. Only repository files import it. Tests run the same migrations on PGlite, an in-process PostgreSQL, so `pnpm test` needs no Docker. See the `room-with-agents` change, decisions 1 to 3. |
| Streaming | Server-Sent Events first | Enough for chat. Redis and WebSockets are added when real collaboration needs them. |
| Python | Only as isolated workers when a capability needs it | Data science and audio analysis may need it. It sits behind the Tool interface, so the Core does not change. |
| Repository | One monorepo with pnpm workspaces | Simple and enough for two apps. Turborepo or Nx can be added later without a rewrite. |

### Alternatives considered

- **Claude Agent SDK**: built for coding agents (files, shell), Claude-only. Heavy for small typed calls in a multi-user backend. May still fit a Development Room later.
- **Calling the Anthropic API directly**: full control and a close match to the Step and Tool model, but locks the product to one provider and means writing the loop, retries and streaming by hand.
- **LangGraph**: strong for branching, stateful graphs. The Research pipeline is mostly linear with two parallel steps, which plain code handles, so the extra concepts are not needed yet.
- **Prisma, or Kysely with a separate migration tool, for data access**: Prisma has a heavier toolchain and its own schema language; Kysely needs a second tool for migrations and gives no schema-to-types link.
- **Python backend**: best ecosystem for data and ML, but it would undo the AI SDK decision and duplicate the contracts shared with the web app.
- **Nx**: powerful, but it adds configuration that two packages do not need.
- **Next.js monolith**: simplest to deploy, but long tasks conflict with serverless limits.

## 2. System overview

```mermaid
flowchart LR
    User([User]) --> Web

    subgraph Web["apps/web (Next.js)"]
        UI[House and Room UI]
        Scene[3D scene - React Three Fiber]
        Workspace[Workspace components]
    end

    subgraph Api["apps/api (Node)"]
        Core[Core: houses, rooms, permissions]
        Runtime[Agent runtime: Step, Tool, Provider, Artifact]
        Jobs[Long-running jobs]
    end

    Web -- HTTP and SSE --> Api
    Core --> DB[(PostgreSQL)]
    Runtime --> LLM[Model providers via AI SDK]
    Runtime --> Tools[Tool providers: search, scrape, MCP]
    Runtime -.-> Workers[Python workers - optional]
    Jobs --> Runtime
```

Rules that shape this diagram:

- The **Core** has no domain logic. Chess, research or development behavior arrives as capabilities.
- The web app never runs code requested by an agent. Agents emit validated UI actions, and the Workspace renders only registered components.
- The 3D scene is presentation. Product state lives in the API, so a 2D fallback can show the same content.

## 3. Repository layout (planned)

```
ai-agent-home/
  apps/
    web/          Next.js app
    api/          Node service
  packages/
    shared/       contracts and types (created when first needed)
  docs/
  openspec/
  assets/
  pnpm-workspace.yaml
  package.json
```

`packages/shared` is not created until two apps need to share something. The first change only needs `apps/web` and `apps/api`.

## 4. Agent runtime

Agents are configuration over one generic runtime. The four interfaces from `features/FEAT2-room-content-research.md`:

- **Tool**: an action with input and output schemas.
- **Provider**: a swappable implementation of a tool kind (for example search or scrape).
- **Step**: a unit of a workflow, either a deterministic tool call, one LLM call with an output schema, or an agent loop.
- **Artifact**: a typed, persisted output passed between steps.

The AI SDK handles model calls, structured output and streaming. The runtime on top of it defines the workflow. Each step can use a different model, for example a cheap one for parallel extraction and a stronger one for synthesis.

## 5. 3D scene

- Built with React Three Fiber, using GLB models from `assets/models/`.
- Monitors and the wall display are screen surfaces that show registered Workspace components.
- Object inventory, prompts and palette: `features/ROOM-3D-OBJECTS.md`.
- The scene reads state and never owns it.

## 6. Security

The security rules live in `openspec/config.yaml` and apply to every change. In short: rooms are isolated by default, external content is untrusted data, secrets are encrypted and never exposed to agents, execution is sandboxed, and every tool call is validated and audited.

## 7. Open decisions

| Topic | Notes |
|---|---|
| API framework | Fastify (recommended), Express or plain Node |
| Authentication | Not chosen |
| Object storage | Not chosen (for files and large assets) |
| Hosting | Not chosen. Must support long-running processes for the API |
| Real-time collaboration | Deferred. Redis and WebSockets when needed |

## 8. First change

`project-scaffold`, kept to the minimum:

- A pnpm monorepo.
- `apps/web`: Next.js with a hello world page.
- `apps/api`: Node service with a single health check route.

No authentication, database, agents or 3D in this change.
