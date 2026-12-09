# Proposal

## Why

The repository has documentation, OpenSpec configuration and agent setup, but no application code. Every later change (houses, rooms, agents, the 3D scene) needs a working base to build on: a monorepo, a web app, an API service and a shared way to run, test and check them.

Doing this first, with the smallest possible behavior, also gives the project its first end-to-end run of the spec-driven workflow and of the base agents and skills, at low risk.

This is the starting point for Phase 1 of the MVP in `docs/APP.md` section 13 (House and Rooms). It delivers none of that phase's features, only the ground they will stand on.

## What Changes

- Add a pnpm workspaces monorepo with two apps: `apps/web` and `apps/api`.
- `apps/web` (`@ai-agent-house/web`): a Next.js app with TypeScript that shows a "Hello World" page.
- `apps/api` (`@ai-agent-house/api`): a Node service with TypeScript, built on Fastify, exposing a single route `GET /health` that returns `200` and `{"status":"ok"}`. It runs in development with `tsx`.
- Shared tooling at the root: Vitest for tests, ESLint and Prettier for lint and formatting, and a TypeScript type check.
- Root scripts so that `pnpm install` and `pnpm dev` start both apps, and one command each for test, lint and type check.
- Record each technology choice, with alternatives and reasons, in `design.md`.

### Out of Scope

- Authentication, users, Houses, Rooms and agents (the next change, `first-room`).
- Database and any persistence.
- The 3D scene and the models in `assets/`.
- Shared packages such as `packages/shared`. They are created when two apps first need to share something.
- Turborepo or Nx. They can be added later without a rewrite.
- Docker, CI and deployment.
- The agent runtime and the AI SDK.

## Capabilities

### New Capabilities

- `api-health`: the API service reports that it is running through a health check route.
- `web-home`: the web app serves a home page that confirms it is running.
- `workspace-tooling`: a contributor can install, run, test, lint and type-check the whole project from the repository root with a fixed set of commands.

### Modified Capabilities

None. There are no existing specs.

## Impact

- New directories: `apps/web`, `apps/api`.
- New root files: `package.json`, `pnpm-workspace.yaml`, base TypeScript, ESLint, Prettier and Vitest configuration, and a lockfile.
- New dependencies: Next.js and React, Fastify, TypeScript, tsx, Vitest, ESLint and Prettier.
- `.gitignore` may need entries for build output.
- Documentation: `README.md` "Getting started" gains the real install and dev commands.
- No effect on `docs/`, `openspec/` or `assets/` beyond the README.
- Assumed environment: Node 22 and pnpm 9, which are what is installed on the development machine.
