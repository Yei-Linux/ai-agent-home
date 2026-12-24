# Design

## Context

See `proposal.md` for the motivation and `docs/features/FEAT1-first-room.md` section 5 for the brief. Seven choices were settled before the proposal (Drizzle, the AI SDK helpers, definition files plus a seed command, instructions stored in the database, CSS Modules, `ANTHROPIC_API_KEY`, a Next.js rewrite). This design records them with their alternatives and decides everything the brief left open.

Current state, as observed in the code:

- **API:** Fastify 5, ESM, `buildServer()` in `src/app.ts` registers modules under the `/api` prefix and does not listen. `src/config.ts` validates settings by hand and throws `ConfigError`. `src/server.ts` loads `apps/api/.env` with `process.loadEnvFile`, so a value in the shell wins over the file. The only route is `GET /api/health`.
- **Web:** Next.js 16 App Router, React 19, no `next.config`. `scripts/dev.ts` loads `apps/web/.env.local` and then starts `next dev -p <WEB_PORT>`, so `next.config` sees the variables from that file.
- **Not there yet:** a database, any model call, validation of request bodies, an error plugin, a root `docker` file.

Constraints that shape the approach: the layers and rules of the `node-api-practices` skill (routes, service, repository; dependencies passed in; existing code is not moved as a side effect), the `security-baseline` skill, and `openspec/config.yaml` (rooms isolated, secrets never exposed, agents are configuration over one generic runtime).

## Goals / Non-Goals

**Goals:**
- One generic chat path that serves every agent from data, so a fourth agent is a file and not code.
- Isolation by owner enforced in the services and covered by a test, from the first query.
- A test suite that runs with no Docker, no network and no model key.

**Non-Goals:**
- The Core "runtime" of `docs/APP-ARCHITECTURE.md` section 4 (Step, Tool, Provider, Artifact). This change makes one model call per message and nothing else. The module is kept small so the runtime can grow around it.
- A multi-instance API. The busy guard and the rest of the state assume one process.
- Deploying anything. The API stays bound to loopback and has no authentication.

## Decisions

### 1. Data access: Drizzle ORM with `pg`

Use `drizzle-orm` `~0.45.4` (Apache-2.0), `drizzle-kit` `~0.31.11` (MIT, dev only) and the `pg` driver `^8.23` (MIT). The schema is TypeScript, migrations are plain SQL files committed in `apps/api/drizzle/`, and they are applied by Drizzle's programmatic migrator, so the same settings loader is used. Only `*.repository.ts` files import Drizzle; services see interfaces.

Stay on the stable `0.45` line. The registry also has `1.0.0-beta` tags, and a beta is not a base for the first schema.

| Alternative | Why not |
|---|---|
| Prisma | Heavier toolchain (a generated client and an engine), and the schema lives in its own language. |
| Kysely plus a migration tool | A good query builder, but it needs a second tool for migrations and gives no schema-to-types link. |
| Driver `postgres` (postgres.js) instead of `pg` | Also supported. `pg` is the most widely used and documented, so it is the lower-risk default. |

### 2. Tests use PGlite, not Docker

Repository and migration tests run the real migration files on `@electric-sql/pglite` (an in-process PostgreSQL), through `drizzle-orm/pglite`. Service tests use in-memory fake repositories. Route tests use `app.inject()` with a fake model. As a result `pnpm test` needs no Docker, no network and no key.

| Alternative | Why not |
|---|---|
| A test database in the Docker container | The most faithful, but `pnpm test` would fail whenever Docker is off, and every contributor and every CI run would need it. |
| Fakes only | The access rules and constraints (foreign keys, unique keys, the owner column) would never run against SQL. |

Fallback if PGlite cannot apply a migration: use a second database in the container for repository tests only, as a separate script.

### 3. Data model

```
rooms          id uuid pk, owner_id uuid not null, key text null, name text not null, created_at
               unique (owner_id, key)         -- key identifies seeded rooms; user-made rooms have none
agents         id uuid pk, room_id fk (cascade), key text not null, position int not null,
               name, role, instructions text not null, model_provider text not null,
               model_name text not null, created_at, updated_at
               unique (room_id, key)
conversations  id uuid pk, room_id fk, agent_id fk (cascade), owner_id uuid not null, created_at
               unique (agent_id, owner_id)    -- one running conversation per user and agent
messages       id text pk, conversation_id fk (cascade), seq bigint identity, role text,
               parts jsonb not null, created_at
               check (role in ('user','assistant')), index (conversation_id, seq)
```

- **Owner, no users table.** `owner_id` is a plain UUID and the current user is the constant `LOCAL_USER_ID`. A `users` table with a foreign key arrives with accounts (slice 3); the migration adds it and the local user becomes its first row. The alternative, a seeded `users` table now, adds a table nobody reads.
- **Conversation per user and agent.** The unique key keeps one running thread, with no "new chat" yet, but leaves room for it. `owner_id` is stored on the conversation so that sharing a Room later does not mix users' threads.
- **Message ids are text, generated by the server.** The AI SDK's UI messages use string ids. The server always assigns the id, so a client cannot choose or reuse one.
- **Order by `seq`,** a database identity column, and not by timestamp, so messages saved in the same millisecond keep their order.
- **`parts` is `jsonb`** holding the AI SDK message parts. Only text parts are accepted today (see the spec), and validation happens at the edge, not in the column.

### 4. Where the agents come from

`apps/api/agents/youtube-room/` holds `room.json` (`key`, `name`) and, per agent, `<key>.json` (`key`, `position`, `name`, `role`, `model: { provider, name }`) next to `<key>.md` (the instructions). Both are validated with zod when `pnpm db:seed` reads them, and the seed upserts by `(owner, room key)` and `(room, agent key)`. `provider` is limited to `anthropic` for now.

JSON plus Markdown needs no new parser (a front-matter library would be one more dependency) and keeps the prose readable and reviewable as a Markdown diff. Seeding only touches agents it defines, so agents created later through the product are never overwritten, but a manual edit to a seeded agent is replaced on the next seed. That is the intended direction: the files are the source of truth for seeded agents.

Every agent uses `claude-sonnet-5-5` (see decision 8).

### 5. API structure and the current-user seam

New code follows the skill: `src/modules/{rooms,agents,chat}/` with routes, service, repository and schemas, `src/db/` (client, schema, migrate, seed), `src/shared/` (domain errors, current user, secret) and `src/plugins/error-handler.ts`. Controllers are merged into the routes files while they are small. Existing files (`app.ts`, `config.ts`, `server.ts`, `routes/health.ts`) stay where they are and are extended in place.

- **Current user:** `getCurrentUserId(request)` in `src/shared/current-user.ts` is the only place that decides who is calling. It returns `LOCAL_USER_ID`. Controllers pass the id into services as an argument; no controller reads a user id from a header or a body (a spec scenario covers this).
- **Isolation policy in the service:** `roomService.getOwnedRoom(userId, roomId)` throws `RoomNotFoundError` when the room is missing or owned by someone else. Agent and chat services call it first, so a wrong room can never reach an agent or a message. The agent lookup is by `(roomId, agentId)` and throws `AgentNotFoundError`.
- **Errors:** services throw typed domain errors with a stable code. One plugin maps them to `{ error: { code, message } }`, maps zod failures to `400 VALIDATION_FAILED`, and answers anything else with a generic `500` after logging only the error name.
- **Routes:** `GET /api/rooms`, `GET /api/rooms/:roomId/agents`, `GET` and `POST /api/rooms/:roomId/agents/:agentId/messages`. Nouns, plural, two levels of nesting, as in the conventions. The `POST` that streams answers `200`, not `201`, because the response is the stream and not the created resource.
- **Lists:** responses use the `{ items, nextCursor }` envelope with `nextCursor: null`, but no `limit` or `cursor` parameters yet. A Room has a handful of agents and a conversation is read whole. This knowingly departs from the pagination convention; it is revisited when a list can grow without a bound.
- **Response shapes are explicit mappers,** and tests assert the exact keys, so a database row or the instructions can never be returned by accident.

### 6. Validation: zod, called by hand

Use `zod` `^4.6` for request bodies, path parameters and the definition files, called with `schema.parse` at the edge of each route. `ai` already requires `zod` as a peer dependency, so this adds no new package family. The alternatives:

| Alternative | Why not |
|---|---|
| `fastify-type-provider-zod` | One more dependency and a moving integration with zod 4, for a handful of routes. |
| Fastify's built-in JSON Schema (Ajv) with TypeBox | A second schema language next to the one the AI SDK uses. |

Settings keep the hand-written style of `config.ts` (small `parseX` functions that throw `ConfigError`), so the existing file stays consistent. Zod is not used there.

### 7. Settings and secrets

`Config` gains `databaseUrl` and `anthropicApiKey`. Both are wrapped in a small `Secret` class whose `toString`, `toJSON` and inspect output are `"[redacted]"`, and whose value is read only by `reveal()`. This keeps the key and the database password out of logs even if a whole config object is logged by mistake. `DATABASE_URL` is checked with `new URL` (scheme `postgres` or `postgresql`), and every `ConfigError` names the variable and never contains its value. A key that is blank after trimming is refused. The key is not checked against a pattern, because a made-up prefix check would reject valid keys; a wrong key shows up as `MODEL_UNAVAILABLE`.

The key is passed explicitly to `createAnthropic({ apiKey })` instead of relying on the provider's own read of `ANTHROPIC_API_KEY`. That keeps one validated source and means tests never touch the real variable.

### 8. The model call

`ModelRegistry.getModel({ provider, name })` returns an AI SDK language model. The real implementation supports `anthropic` and builds the model with the key from the config. Tests pass a registry with a mock model from the SDK's test helpers, so the answer, its chunks and its failures are controlled.

All three agents use `claude-sonnet-5-5`: a strong writer at a cost that suits a paid call on every message. Opus costs more with no need yet, and Haiku 4.5 is cheaper but weaker at long scripts. The model is data, so changing it is a file edit and a seed.

### 9. Streaming path

The chat service validates and saves the user message first, then calls `streamText` with the agent's instructions as the system prompt and the agent's own messages as the history (converted with `convertToModelMessages`). The UI stream is built with `toUIMessageStream({ stream: result.stream, originalMessages, generateMessageId, onEnd, onError })` and sent as a Web `Response` from `createUIMessageStreamResponse`; the route copies its status and headers into the Fastify reply and sends its body as a Node stream.

I checked the installed `ai@7.1.20` types: these functions and options exist (`toUIMessageStream` with `originalMessages`, `generateMessageId`, `onEnd`, `onError`; `createUIMessageStreamResponse`; `convertToModelMessages`; `validateUIMessages`; `result.stream`; `result.consumeStream()`). What I did not verify is the exact payload of `onEnd` and how it reports an aborted stream, so the first task is a short spike (tasks 1.x).

- **Errors in the stream:** `onError` returns the fixed string `MODEL_UNAVAILABLE`, never the provider's message. The server logs only the error's name and status code, never its message or body, because a provider could echo a header.
- **Client leaves:** `result.consumeStream()` is called without awaiting, so the answer completes and `onEnd` saves it. A fixed output cap (`maxOutputTokens`, 8192) and a total time limit (`AbortSignal.timeout`, 120 seconds) bound the cost of an answer that nobody is reading.
- **Busy guard:** a small in-memory set of conversation ids, behind an interface, makes a second message for the same conversation fail with `409 CONVERSATION_BUSY`. It is released when the answer ends, fails or aborts. It works for one process only (see Risks).
- **Order of checks:** validation, room and agent lookup and the busy guard all run before the stream starts, so they return normal JSON errors. Only model failures use the stream's error.

| Alternative | Why not |
|---|---|
| `pipeUIMessageStreamToResponse(reply.raw)` | Writes to the raw Node response and bypasses Fastify's hooks and headers. |
| A plain text stream of our own | Matches the choice already made to use the SDK helpers; it would mean writing the client protocol by hand. |

### 10. Web: forward, pages and chat state

- **Forward:** `apps/web/next.config.ts` rewrites `/api/:path*` to `${API_URL}/api/:path*`. The destination comes from configuration, never from the request, so it cannot be used to reach other hosts. `scripts/api-url.ts` validates `API_URL` the same way `web-port.ts` validates the port, and `scripts/dev.ts` calls it before it starts Next.
- **Server reads:** `app/room/page.tsx` is a server component. It calls the API directly at `API_URL` (not through the rewrite), with a timeout, for the Room, the agents and each agent's messages. If the API cannot be reached it renders the "could not load" state.
- **Chat:** `app/room/` has a client component `AgentChat` per agent, built on `useChat` from `@ai-sdk/react` with `DefaultChatTransport` pointed at the agent's `messages` path and `prepareSendMessagesRequest` sending only the last message. All three `AgentChat`s stay mounted and the inactive ones are hidden, so an answer that is arriving for one agent keeps arriving while the user looks at another, and each reports its status to the list.
- **Status** is derived from the chat state on the client ("Ready" or "Responding"). It is not stored.
- **Text only:** messages render as React text nodes. No `dangerouslySetInnerHTML`, no Markdown renderer in this change.
- **Styling:** CSS Modules and a few CSS variables for the palette of `ROOM-3D-OBJECTS.md`, defined once in `app/globals.css`. No styling library.
- **Home:** a plain link to `/room` and no data fetching, so the home page stays independent of the API.
- **Route:** `/room` shows the current user's first Room, from `GET /api/rooms`. The alternative `/rooms/[roomId]` fits the House better, but a page with a list in front of it is the work of slice 4. The route and the data load are small enough to change then.

### 11. Database container and commands

A `compose.yaml` at the root defines one service, PostgreSQL, with a named volume, a `pg_isready` health check and the port published as `127.0.0.1:5432:5432`. The credentials are development-only values (`agent_house`), committed because the database is reachable only from loopback. Root scripts: `db:up` (`docker compose up -d --wait`), `db:down` (`docker compose down`, keeps the volume), `db:destroy` (`docker compose down -v`, removes the data), `db:migrate`, `db:seed` and `db:generate` (creates a migration from schema changes). The PostgreSQL image is `postgres:18`. Version 19 was released on 2026-11-19, a month ago; a major version that new is not a safe default for a first schema. Confirm that the tag exists when the container is first started.

`pnpm dev` does not start the database. Starting a container as a side effect of a dev command hides a dependency; the README states the order instead.

### 12. Dependencies added

| Package | Where | Version | License | Why |
|---|---|---|---|---|
| `ai` | api, web | `^7.1.20` | Apache-2.0 | Model call and UI message stream (web: `DefaultChatTransport`) |
| `@ai-sdk/anthropic` | api | `^4.0.128` | Apache-2.0 | Claude provider |
| `@ai-sdk/react` | web | `^4.0.216` | Apache-2.0 | `useChat` |
| `zod` | api | `^4.6.7` | MIT | Validation, and a peer of `ai` |
| `drizzle-orm` | api | `~0.45.4` | Apache-2.0 | Data access |
| `pg` and `@types/pg` | api | `^8.23` | MIT | PostgreSQL driver |
| `drizzle-kit` | api, dev | `~0.31.11` | MIT | Generates migrations |
| `@electric-sql/pglite` | api, dev | `~0.6.4` | Apache-2.0 | Tests (no install scripts; `drizzle-orm/pglite` exists in 0.45.4) |

`@ai-sdk/react` requires React 19.0.1, 19.1.2 or 19.2.1 or later; the web app is on 19.3.1. All three AI SDK packages require Node 22 or later, which is the project's version. Before each install, read the package's install scripts and run `pnpm audit`, as the security skill requires.

## Risks / Trade-offs

- **The AI SDK 7 details are only partly verified** (the `onEnd` payload, an aborted stream, the mock model helper) → a spike runs first and its result is written to this file before the rest is built.
- **The Next.js rewrite may buffer the stream or cut a long answer** (its proxy has no documented timeout option, and gzip applies under `next start`) → a spike tests a slow stream through the rewrite in both `next dev` and `next start`. If it buffers or cuts, fall back to calling the API directly with CORS limited to a list of known origins, as the brief allows.
- **PGlite may not match PostgreSQL in some case** → the fallback in decision 2, and a rule that migrations use only standard SQL.
- **No authentication.** Anyone who can reach the API acts as the local user → it is bound to loopback, and it needs a JSON content type, which a web page on another site cannot send without a CORS preflight that the API never allows. It must not be exposed beyond the machine before accounts exist.
- **A provider error could echo a secret** → only the error's name and status code are logged, `onError` returns a fixed string, and a test uses a key-shaped test value that a fake model deliberately includes in its error.
- **Costs.** Every message is a paid call, the whole history is sent each time, and nothing yet limits its length → a cap per message (10000 characters) and per answer, one answer at a time, and the history limit is left to the work on agent limits. A very long conversation will get slower and dearer.
- **The busy guard lives in memory** → fine for one process; a second API instance would need a database lock. Noted for the move to production.
- **Re-seeding replaces edits made to seeded agents in the database** → intended, and written in the README.
- **A fixed local user hides a missing `users` table** → the owner column and the single `getCurrentUserId` place are the seam; the accounts change adds the table and the foreign key.
- **Port 5432 may already be in use on the contributor's machine** → the README says so; making the port configurable is left until it is needed.

## Migration Plan

First-time setup after this change, in order: start Docker Desktop, copy `apps/api/.env.example` to `apps/api/.env` and `apps/web/.env.example` to `apps/web/.env.local` (the key may stay in the shell), then `pnpm install`, `pnpm db:up`, `pnpm db:migrate`, `pnpm db:seed` and `pnpm dev`. The API will no longer start without the two new settings; the README and both example files say so.

Rollback: revert the change; `pnpm db:destroy` removes the local data. There is no deployed environment and no data worth keeping.

## Open Questions

- Whether `db:destroy` should ask for confirmation. Not needed while the only data is development data.
- The exact palette variables in `globals.css`. They are read from `ROOM-3D-OBJECTS.md` when the page is built and do not change the specs.
