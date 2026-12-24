# Proposal

## Why

The scaffold has a "Hello World" page and a health check, but nothing yet proves the central idea of the product: a Room is a working environment with specialized agents, not a chat with custom instructions (`docs/APP.md` section 2.2). This change builds the smallest real Room: a page where the user sees three agents and talks to each one, with the answer streaming in and the conversation kept. It is the first slice of the MVP Phase 1 (House and Rooms, `docs/APP.md` section 13), narrowed to one Room. It also introduces the first database, the first model call and the first access checks, so the foundations are decided once and reused by every later change.

The brief is `docs/features/FEAT1-first-room.md`, section 5 (change 1A). Its open questions were settled before this proposal; the design records each choice with its alternatives.

## What Changes

- A PostgreSQL database for development in a Docker container, with versioned migrations, and commands to start it, migrate it and seed it.
- A **Room** owned by a user. The data stores the owner, and every access check goes through "the current user", which returns one fixed local user for now. A Room of another owner is reported as not found.
- **AgentDefinition as data** (id, room, name, role, instructions, model as provider plus model name). Three agents are created from definition files in the repository by a seed command: topic researcher, scriptwriter and media planner. The database is the source at runtime.
- **Conversations and messages** saved per agent in a Room, so a reload keeps them.
- A **chat endpoint** that streams the model's answer using the AI SDK with Claude, and saves the user message and the finished answer. The key is `ANTHROPIC_API_KEY`, read only by the API.
- A **2D room page** with the agent list (name, role, status) and the chat of the selected agent. The web app forwards `/api/*` to the API, so the browser sees one origin.
- The **script structure** (`Script`, `MediaPlan`) is written into the scriptwriter's and media planner's instructions, as in section 7 of the brief.
- **BREAKING (settings):** the API now refuses to start without `ANTHROPIC_API_KEY` and `DATABASE_URL`. Anyone running `pnpm dev` must set them in the shell or in `apps/api/.env`.

## Capabilities

### New Capabilities
- `dev-database`: the development database, its migrations and the commands that start, migrate and seed it.
- `rooms`: Rooms owned by a user, the current-user seam and the isolation between owners.
- `agents`: AgentDefinition as data, the three agents of the YouTube room and how they are created.
- `agent-chat`: conversations and messages, the streaming chat endpoint and its error handling.
- `room-page`: the 2D room interface in the web app, with the agent list and the chat.

### Modified Capabilities
- `environment-config`: the API requires `ANTHROPIC_API_KEY` and `DATABASE_URL` at startup, the web app gets the address of the API, and the examples list the new settings. The existing scenario "The API starts without a settings file" changes, because a startup with no key is now an error.
- `web-home`: the home page gains a link to the room page, without calling the API.

## Impact

- **Code:** `apps/api` gets modules for rooms, agents and chat, a database layer (Drizzle), a model registry and request validation. `apps/web` gets the room page, the chat component and a rewrite of `/api/*`. No existing route changes. `/api/health` is untouched.
- **New dependencies:** `ai`, `@ai-sdk/anthropic`, `zod`, `drizzle-orm`, `pg` and `drizzle-kit` plus `@electric-sql/pglite` for tests in the API; `ai` and `@ai-sdk/react` in the web app. Versions and alternatives are in `design.md`.
- **Infrastructure:** a Docker container with PostgreSQL. Docker Desktop must be running to use the app, but not to run the tests.
- **Secrets:** a new secret, the Anthropic key. It stays in the API's environment and never reaches the browser, the logs or an error response.
- **Cost:** every message sent to an agent is a paid model call.

## Out of scope

Accounts and login, the House, the 3D room (change `room-3d-scene`), tools such as web search and scraping, automatic handoff between agents, a model selector, per-user keys, scheduled work, media generation, video editing, voice, knowledge management, a readiness check for the database, limits on tokens and on conversation length, and any change to the existing health check.
