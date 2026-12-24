# Tasks

Each group lands its own tests and documentation. Run `pnpm test`, `pnpm lint`, `pnpm typecheck` and `pnpm format:check` at the end of every group. Never print the value of `ANTHROPIC_API_KEY` or `DATABASE_URL` in any command or output.

## 1. Spikes: verify the two unverified parts before building

- [ ] 1.1 In `apps/api`, install `ai`, `@ai-sdk/anthropic` and `zod` at the versions of `design.md` (read each package's install scripts first, run `pnpm audit`). Write a throwaway test with the SDK's mock model that builds a stream with `toUIMessageStream`, and record in `design.md` decision 9 the real shape of the `onEnd` payload, what it reports when the stream is aborted, the name of the mock model helper, and the name of the output-cap option of `streamText`. Verify: the findings are written in `design.md` and the throwaway test is deleted.
- [ ] 1.2 Test the rewrite with a throwaway Node server that sends one chunk per second for 90 seconds, and a throwaway `next.config.ts` that forwards `/api/*` to it. With `curl --no-buffer`, check in `next dev` and in `next start` that chunks arrive one by one and that the connection is not cut. Verify: the result is written in `design.md` risks. If chunks are buffered or the connection is cut, stop and ask the user before choosing the CORS fallback. Delete the throwaway files.

## 2. API settings and secrets

- [ ] 2.1 Add the `Secret` class in `apps/api/src/shared/secret.ts`: its `toString`, `toJSON` and inspect output are `"[redacted]"` and only `reveal()` returns the value. Verify: tests show `JSON.stringify`, a template string and `util.inspect` never contain the value.
- [ ] 2.2 Extend `loadConfig` in `apps/api/src/config.ts` with `databaseUrl` and `anthropicApiKey` (both `Secret`s): required, trimmed, `DATABASE_URL` must be a `postgres` or `postgresql` URL, and every `ConfigError` names the variable without the value. Verify: tests for the scenarios of the spec (missing key, blank key, missing address, invalid address without the value in the message, the key value absent from every error).
- [ ] 2.3 Test that a value set in the shell wins over `apps/api/.env` for `ANTHROPIC_API_KEY`, using the existing `loadEnvFileIfPresent`. Verify: the test passes.
- [ ] 2.4 Update `apps/api/.env.example` (`DATABASE_URL` with the development-only value, `ANTHROPIC_API_KEY` empty with a comment) and the settings table and getting-started text in `README.md`. Verify: the API started without the key exits with a non-zero code and an error that names `ANTHROPIC_API_KEY` and does not show any value.

## 3. Database and migrations

- [ ] 3.1 Add `compose.yaml` (PostgreSQL 18, named volume, `pg_isready` health check, port published as `127.0.0.1:5432:5432`, development-only credentials) and the root scripts `db:up`, `db:down` and `db:destroy`. Verify, with Docker running: `pnpm db:up` ends healthy, `docker compose config` shows the loopback binding, and data written before `db:down` and `db:up` is still there. Confirm the `postgres:18` tag exists; if it does not, stop and ask.
- [ ] 3.2 Install `drizzle-orm`, `pg`, `@types/pg`, `drizzle-kit` and `@electric-sql/pglite` in `apps/api` at the versions of `design.md` (read install scripts, run `pnpm audit`). Verify: `pnpm install` and `pnpm typecheck` pass.
- [ ] 3.3 Write the schema of `design.md` decision 3 in `apps/api/src/db/schema.ts`, add `drizzle.config.ts` and the `db:generate` script, and generate the first migration into `apps/api/drizzle/`. Verify: the SQL file is committed-ready and creates the four tables with their keys, unique constraints, check and indexes.
- [ ] 3.4 Add `apps/api/src/db/client.ts` (a connection pool from the `Secret`) and `apps/api/src/db/migrate.ts` with the `db:migrate` script. Verify against the container: an empty database gets the four tables, and a second run applies nothing and exits `0`.
- [ ] 3.5 Add a test helper that applies the migration files to PGlite, and tests of the constraints: a Room needs an owner, `(owner, key)` and `(room, key)` are unique, a message role outside `user` and `assistant` is rejected, and deleting a Room removes its agents, conversations and messages. Verify: `pnpm test` passes with Docker stopped.
- [ ] 3.6 Document the database commands and the setup order in `README.md`, and record the data access decision in `docs/APP-ARCHITECTURE.md` (the decisions table, and remove "Data access layer" from the open decisions). Verify: the commands in the README run as written.

## 4. Shared API pieces

- [ ] 4.1 Add the domain errors (`RoomNotFoundError`, `AgentNotFoundError`, `ConversationBusyError`) and `plugins/error-handler.ts`: the `{ error: { code, message } }` shape, zod errors as `400 VALIDATION_FAILED`, any other error as a generic `500` with only the error's name logged. Verify: tests for each mapping, including that a thrown error containing a SQL statement and a file path does not appear in the response.
- [ ] 4.2 Add `LOCAL_USER_ID` and `getCurrentUserId(request)` in `apps/api/src/shared/current-user.ts`. Verify: a test shows that a header and a body field naming another user do not change the result.

## 5. Rooms and agents on the API

- [ ] 5.1 Write the rooms repository (interface and Drizzle implementation) and the rooms service with `listRooms(userId)` and `getOwnedRoom(userId, roomId)`. Verify: service tests with a fake repository, and repository tests on PGlite, show that a Room of another owner and a Room that does not exist raise the same error.
- [ ] 5.2 Add `GET /api/rooms` with an explicit response mapper (`id` and `name` only) and the `{ items, nextCursor: null }` envelope. Verify: `app.inject()` tests for the scenarios of `rooms` (listing, other owner's Room not listed, malformed id `400`, identical `404` bodies).
- [ ] 5.3 Write the agents repository and service and `GET /api/rooms/:roomId/agents` (items with `id`, `name`, `role` only, in `position` order). Verify: tests for the scenarios of `agents` (order, exact keys, no instructions anywhere in the response, other owner's Room `404`).
- [ ] 5.4 Let `buildServer` receive its dependencies and register the rooms and agents modules and the error plugin, keeping `/api/health` untouched. Verify: the existing `app.test.ts` and health tests pass unchanged, and the new route tests pass.

## 6. Agent definitions and seed

- [ ] 6.1 Write `apps/api/agents/youtube-room/room.json` and, for the topic researcher, the scriptwriter and the media planner, a `.json` and a `.md` each. The scriptwriter's instructions require the `Script` structure and the media planner's the `MediaPlan` structure of section 7 of the brief; all three use `claude-sonnet-5-5`. Verify: tests read the files and assert the field names named in the `agents` spec.
- [ ] 6.2 Write the definition loader (validated with zod, provider limited to `anthropic`) and the idempotent seed function, with the `db:seed` script. Verify on PGlite: three agents in order, a second run creates no duplicates, changed instructions are applied and the conversation is kept, a fourth definition file in a temporary folder creates a fourth agent with no code change, and a malformed file fails with a clear error.
- [ ] 6.3 Run `pnpm db:migrate` and `pnpm db:seed` twice against the container. Verify with a query that there is one Room owned by the local user and three agents, and that starting the API does not create any data. Document the seed and its re-seed behavior in `README.md`.

## 7. Chat on the API

- [ ] 7.1 Write the conversations and messages repository (read in `seq` order, find or create the conversation of `(agent, owner)`, append a message). Verify on PGlite: order is kept for messages saved at the same instant, one conversation per agent and owner, and conversations of different agents are separate.
- [ ] 7.2 Write the `ModelRegistry` interface and the Anthropic implementation built with the explicit key. Verify: a test shows the real implementation reads the key only from the `Secret` passed in, and that an unknown provider raises a clear error.
- [ ] 7.3 Write the chat service: the message schema (text parts only, 1 to 10000 characters after trimming, role `user`), the busy guard behind an interface, saving the user message first, the call with the agent's instructions, model and own history, the stream with `onEnd` saving and `onError` returning `MODEL_UNAVAILABLE`, `consumeStream`, and the output and time caps. Verify with a fake repository and the mock model: each scenario of `agent-chat` has a passing test, including disconnect, `409` for the same conversation and `200` for another agent, and a provider failure that leaves the user message and no assistant message.
- [ ] 7.4 Add the routes `GET` and `POST /api/rooms/:roomId/agents/:agentId/messages`, with the Web `Response` copied into the Fastify reply, and the `AGENT_NOT_FOUND` case for an agent of another Room. Verify with `app.inject()`: the answer arrives in more than one part, the user message is saved before the first part, reload returns both messages, and the validation cases return `400` without calling the model.
- [ ] 7.5 Add the key-leak test: the configured key is a recognizable test value, the mock model fails with an error containing it, and the logger writes to a captured stream. Verify: the value is absent from the response, the stream and the captured log, and that the log contains only the error name and status code.
- [ ] 7.6 Create the real dependencies in `server.ts` (pool, repositories, services, registry) and run one real message. Verify, with the key already in the shell and without printing it: `curl --no-buffer` on `POST /api/rooms/<id>/agents/<id>/messages` against the running API streams a Claude answer, and `GET` of the same path returns both messages.

## 8. Web: API address and forward

- [ ] 8.1 Add `apps/web/scripts/api-url.ts` (default `http://localhost:3001`, only `http` or `https`, an error that names `API_URL`) and call it from `scripts/dev.ts` before Next starts. Verify: tests like those of `web-port.ts` for default, from the file and invalid, and `pnpm dev` with `API_URL=ftp://x` exits with an error naming `API_URL`.
- [ ] 8.2 Add `apps/web/next.config.ts` with the `/api/:path*` rewrite to `API_URL`, applying the result of task 1.2 (for example `compress` if it was needed). Verify: a test of the exported rewrite function for the default and a custom address, and `pnpm typecheck` passes.
- [ ] 8.3 Update `apps/web/.env.example` with `API_URL` and the web row of the settings table in `README.md`. Verify: the example lists `WEB_PORT` and `API_URL`.

## 9. Web: the room page

- [ ] 9.1 Install `ai` and `@ai-sdk/react` in `apps/web` at the versions of `design.md` (read install scripts, run `pnpm audit`). Verify: `pnpm install` and `pnpm typecheck` pass.
- [ ] 9.2 Add a server-side API client in `apps/web/lib/` with a timeout for the rooms, agents and messages reads. Verify: tests with a mocked `fetch` for success, a non-`200` answer and an unreachable API.
- [ ] 9.3 Add the `AgentList` component (name, role, status; selection exposed with `aria-current`; buttons reachable by keyboard). Verify: component tests for the content, the selection and keyboard use.
- [ ] 9.4 Add the `AgentChat` component with `useChat` and `DefaultChatTransport` sending only the last message, rendering text as plain text, announcing new messages politely and reporting its status upward. Verify with a fake transport: the message shows at once, the answer grows, the send control is disabled while responding, a `MODEL_UNAVAILABLE` error shows a generic message and keeps the user's message, and a `<script>` in an answer is shown as text.
- [ ] 9.5 Add `app/room/page.tsx` and the `RoomView` that keeps the three chats mounted and hides the inactive ones, with CSS Modules and the palette variables in `app/globals.css`. Verify: tests for the default selection, switching agents, another agent available while one is responding, the "no Room" state and the "could not load" state without a crash.
- [ ] 9.6 Add the link to `/room` on the home page and update its test. Verify: the existing home scenarios still pass, the link is present and the page renders without calling the API.

## 10. Integration and security checks

- [ ] 10.1 Run the whole flow by hand: Docker running, `pnpm db:up`, `pnpm db:migrate`, `pnpm db:seed`, `pnpm dev`, open `/room`, chat with each agent, reload, then stop the API and reload. Verify: every behavior of the `room-page` spec is observed, answers appear progressively in the browser's network panel, and the conversations survive the reload.
- [ ] 10.2 Verify the security constraints. Verify each: `ANTHROPIC_API_KEY` appears in no file of `apps/web`; a web build made with the key in the shell has no file containing its value (list only file names, never the value); the database port is bound to `127.0.0.1`; `git status` shows no `.env` or `.env.local`; a test shows another owner's Room is `404` on every route; `pnpm audit` has no unreviewed high finding.
- [ ] 10.3 Run `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm format:check` and `openspec validate room-with-agents --strict` from the root. Verify: all pass, with Docker stopped for the tests.

## Workflow follow-up

- At the "decide agents" step, choose who implements each group (proposed: `api-developer` for groups 2 to 7, `web-developer` for groups 8 and 9, and the main session for groups 1, 3.1 and 10).
- Run `code-reviewer` before archiving, with attention to the key handling, the access checks and the stream.
- Archive the change with `/openspec-archive-change`, then move task 3 of `TASKS.md` to Done.
