# Proposal

## Why

Two small problems in the scaffold will get worse with every route and every setting added after it.

1. **API routes have no shared prefix.** The health check lives at `/health`. Once the web app and the API share a host or a proxy, and once more routes exist, an `/api` prefix keeps API routes apart from everything else. Moving the one existing route now is cheap. Moving many routes later is not.
2. **Ports and settings have no per-app configuration.** Both apps read the same `PORT` from the shell. Next.js reads `PORT` too, so `PORT=4000 pnpm dev` makes the web app and the API fight for the same port. The README documents this as a warning. Each app needs its own place for its settings before authentication and the database add more.

Both come before `first-room`, which adds many routes and many settings. This is groundwork for Phase 1 of the MVP in `docs/APP.md` section 13 (House and Rooms) and delivers none of its features.

## What Changes

- **BREAKING:** the health check moves from `GET /health` to `GET /api/health`. `GET /health` answers `404`. Nothing else calls it yet.
- The API applies the `/api` prefix in one place, so every future route lives under it.
- The API loads an optional `apps/api/.env` file and reads its port from `PORT`. A `PORT` set in the shell wins over the file. Behavior without a file is unchanged (default `3001`).
- The web app gets its own port setting, `WEB_PORT`, read from an optional `apps/web/.env.local` (default `3000`). It always starts Next.js with an explicit port, so a `PORT` exported in the shell no longer changes the web app. Next.js itself cannot read `PORT` from a `.env` file, so the web app resolves its port in a small start script.
- Each app has a committed `.env.example`. Real `.env` and `.env.local` files stay out of git.
- The README documents the new URLs and settings, and drops the `PORT` warning.

### Out of Scope

- An `API_URL` or `NEXT_PUBLIC_API_URL` variable. The web app does not call the API yet.
- Any new route, CORS, authentication and deployment configuration.
- A shared package for configuration code. The small amount of duplicated port validation stays until two apps need to share more.
- Environment variables for the database, secrets and providers.
- A production start command for either app.
- Making the API restart when its `.env` file changes.

## Capabilities

### New Capabilities

- `environment-config`: each app reads its own settings from its own optional file, with committed examples, git-ignored real files, and settings that do not leak from one app to the other.

### Modified Capabilities

- `api-health`: the health check route moves under `/api`, and the listening port may come from the app's `.env` file.
- `workspace-tooling`: the development URLs change, and each app's port is set independently.

## Impact

- **API:** `apps/api/src/app.ts` (the prefix), `apps/api/src/server.ts` (load the env file), a new small module for the env file, and their tests. New `apps/api/.env.example`. `routes/health.ts` keeps its path and is not moved.
- **Web:** a new TypeScript start script and its pure helper in `apps/web/scripts/`, the `dev` script in `apps/web/package.json`, a test, and a new `apps/web/.env.example`.
- **Docs:** `README.md` (URLs, settings, the removed warning) and the note about the health path in the `node-api-practices` skill.
- **Specs:** deltas for `api-health` and `workspace-tooling`, and a new `environment-config` spec.
- **Dependencies:** no new package. `tsx`, already used by the API, becomes a dev dependency of the web app to run its start script. Loading the settings files uses Node's built-in `process.loadEnvFile` (Node 22 is already required).
- **Breaking:** anything that called `GET /health` must call `GET /api/health`. In this repository nothing else does.
