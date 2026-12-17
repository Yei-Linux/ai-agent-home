# Tasks

A small change in two areas that do not depend on each other. Do it in the main session, no agents needed. Run `pnpm install` once after adding the dependency in group 3.

## 1. API: the /api prefix

- [x] 1.1 Register the health routes with an `API_PREFIX` of `/api` in `apps/api/src/app.ts`, keeping `routes/health.ts` where it is; update `app.test.ts` to call `/api/health`, and add tests that `GET /api/health` answers `200` with `{"status":"ok"}` and that `GET /health` answers `404`; verify `pnpm --filter @ai-agent-house/api test` passes

## 2. API: the settings file

- [x] 2.1 Add `apps/api/src/env-file.ts` with `loadEnvFileIfPresent(path)`, which ignores only a missing file and rethrows any other error, and `env-file.test.ts` covering values loaded from a file, an existing variable not overridden, a missing file, and another error not hidden; verify the API tests pass
- [x] 2.2 Call it once in `apps/api/src/server.ts`, before `loadConfig()`, with the path of `apps/api/.env` resolved from the file location, and add `apps/api/.env.example` listing `PORT=3001`; verify by starting the API with a temporary `apps/api/.env` that sets `PORT=4001` (it listens on 4001), then with `PORT=4002` also exported in the shell (it listens on 4002), then with no file (3001), then with `PORT=abc` in the file (it exits non-zero and names `PORT`); remove the temporary file and stop the servers

## 3. Web: the port

- [x] 3.1 Add `tsx` as a dev dependency of `@ai-agent-house/web` and write `apps/web/scripts/web-port.ts` with `resolveWebPort(env)` and `web-port.test.ts` covering the default `3000`, a valid value, invalid values that name `WEB_PORT`, and a `PORT` that is ignored; verify `pnpm --filter @ai-agent-house/web test` and `typecheck` pass
- [x] 3.2 Write `apps/web/scripts/dev.ts`: load `apps/web/.env.local` if present, resolve the port, start `next dev -p <port>` with the arguments as an array and no shell, and forward `SIGINT`, `SIGTERM` and the exit code; change the `dev` script to `tsx scripts/dev.ts` and add `apps/web/.env.example` listing `WEB_PORT=3000`; verify `pnpm --filter @ai-agent-house/web dev` serves `http://localhost:3000/` with status `200`
- [x] 3.3 Verify the web port by hand: a temporary `apps/web/.env.local` with `WEB_PORT=4000` serves on 4000; `PORT=5555` exported in the shell still serves on 3000; `WEB_PORT=abc` exits non-zero and names `WEB_PORT`; remove the temporary file and stop the servers

## 4. Integration, docs and checks

- [x] 4.1 Verify `pnpm dev` at the root: the web app answers on 3000 and `http://localhost:3001/api/health` answers `200`; with `PORT=4001` in `apps/api/.env` only the API moves; with `WEB_PORT=4000` in `apps/web/.env.local` only the web app moves; with `PORT` exported in the shell only the API moves; remove the temporary files and stop the servers
- [x] 4.2 Verify git handling: with `apps/api/.env` and `apps/web/.env.local` present, `git status` does not list them, and `git check-ignore` confirms both `.env.example` files are not ignored; remove the temporary files
- [x] 4.3 Update `README.md`: the health URL becomes `/api/health` in the layout and the URL table, add the settings (`PORT`, `WEB_PORT`, the example files, the shell wins over the file, a restart is needed after a change), and remove the `PORT` warning; verify the documented commands run as written
- [x] 4.4 Update the sentence about the health path in `.claude/skills/node-api-practices/references/api-conventions.md` so it says the health check now lives at `/api/health`; verify no other document still names the old path with `grep`
- [x] 4.5 Run `pnpm test`, `pnpm lint`, `pnpm typecheck` and `pnpm format:check` from the root; verify all exit with code `0`
- [x] 4.6 Verify the design's security points: both ports are validated before use, the start script passes its arguments as an array with no shell, no real `.env` or `.env.local` file is committed, the examples hold only ports, and `git status` shows no generated files

## Workflow follow-up

- Archive the change so `api-health` and `workspace-tooling` are updated and `environment-config` is created in `openspec/specs/`.
- Update the board in `TASKS.md`: move task 1 to Done.
