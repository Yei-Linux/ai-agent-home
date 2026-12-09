# Design

## Context

The repository has no application code. `docs/APP-ARCHITECTURE.md` already fixes the high-level stack (TypeScript, Next.js, a separate Node service, pnpm workspaces monorepo) and the planned layout (`apps/web`, `apps/api`, `packages/shared` later). This design makes the remaining concrete choices for the scaffold. See `proposal.md` for motivation and scope, and the specs for the required behavior.

Environment on the development machine: Node 22 and pnpm 9.

## Goals / Non-Goals

**Goals:**
- A repository where `pnpm install`, `pnpm dev`, `pnpm test`, `pnpm lint`, `pnpm format:check` and `pnpm typecheck` work from the root.
- A structure that later changes can extend without moving files (an API factory that tests can start without opening a port, one shared TypeScript base).
- Every choice recorded below with its alternatives.

**Non-Goals:**
- A production build, deployment or CI pipeline for the API.
- Any domain logic, persistence, authentication or agent runtime.
- A shared contracts package.

## Decisions

### 1. Monorepo tool: pnpm workspaces only

Use plain pnpm workspaces (`pnpm-workspace.yaml`). Run scripts across packages with `pnpm -r` and `pnpm --filter`.

Alternatives:
- **Turborepo**: adds task caching and ordering. Two packages and a hello world gain nothing from it. Can be added later on top of the same workspaces.
- **Nx**: adds generators, a dependency graph and its own configuration. Too heavy for the current size.
- **npm or Yarn workspaces**: work, but pnpm is already installed, is faster and avoids phantom dependencies through its strict `node_modules`.
- **Separate repositories**: would split shared contracts and the change history. Rejected.

### 2. Layout

```
apps/
  web/   @ai-agent-house/web
  api/   @ai-agent-house/api
package.json            root scripts and shared devDependencies
pnpm-workspace.yaml
tsconfig.base.json
eslint.config.mjs
.prettierrc
```

`packages/shared` is not created. It appears when two apps first need to share a type or schema.

### 3. Web: Next.js with the App Router and TypeScript

The home page is a plain Server Component at `app/page.tsx` that renders "Hello World". It does not call the API.

Alternatives:
- **Vite and React**: simpler, but the project already chose Next.js for routing, server rendering and the React Three Fiber integration later.
- **Remix or other frameworks**: no advantage over the decision already recorded in `APP-ARCHITECTURE.md`.

The Next.js and React versions are the latest stable ones at implementation time, recorded by the lockfile.

### 4. API framework: Fastify

Alternatives:
- **Express**: the most familiar, but it has no built-in schema validation, and the project rule is to validate every input and tool call against a schema. Its TypeScript support is also weaker.
- **Hono**: small and fast, but aimed at edge runtimes. A long-running Node service does not need that.
- **NestJS**: a full framework with decorators and dependency injection. Too much structure for a health check.
- **Plain `node:http`**: no dependencies, but routing, validation and error handling would be written by hand.

Fastify gives built-in JSON Schema validation, good TypeScript types, a plugin system and `inject()` for tests without a network port.

### 5. API structure

- `src/app.ts` exports a `buildServer()` function that creates and returns the Fastify instance with its routes. It does not listen.
- `src/server.ts` reads the configuration, calls `buildServer()` and starts listening.
- `src/routes/health.ts` registers `GET /health`.
- `src/config.ts` reads and validates `PORT`.

Separating the factory from the listener lets tests call `buildServer().inject(...)` with no port and no side effects.

### 6. Configuration: validate `PORT` by hand

`config.ts` parses `PORT`, defaults it to `3001` and throws a clear error for an invalid value. The process exits non-zero (see the `api-health` spec).

Alternatives:
- **A schema library (Zod)** or **`@fastify/env`**: more capable, but there is one variable. The schema library choice belongs to the first change that needs real validation of structured input.

### 7. Language settings

- TypeScript with `strict` enabled in a root `tsconfig.base.json`, extended by each app.
- The API is ESM (`"type": "module"`) with `moduleResolution: "Bundler"` and `noEmit`. It runs through `tsx` and is only type-checked, not compiled.

Alternatives:
- **`NodeNext` resolution**: requires `.js` extensions on every relative import in TypeScript source. It only pays off when compiling for production with `tsc`.
- **CommonJS**: the ecosystem is moving to ESM and Fastify supports it.

### 8. Development runner: `tsx`

`tsx watch src/server.ts` restarts the API when files change.

Alternatives:
- **`ts-node`**: slower and awkward with ESM.
- **Node's built-in type stripping**: still limited (no enums or path aliases) and less proven.
- **`nodemon` with a build step**: an extra moving part.

### 9. Tests: Vitest

One runner for both apps. The API test uses `buildServer().inject()`. The web test renders the page component with React Testing Library in a `jsdom` environment.

Alternatives:
- **Jest**: needs extra setup for TypeScript and ESM, and is slower.
- **`node:test`**: fine for the API, but does not cover React components.

### 10. Lint and format: ESLint with typescript-eslint, and Prettier

A single flat `eslint.config.mjs` at the root, with an override for the web app that adds `eslint-config-next`. Prettier runs separately (`format:check`) and is kept out of ESLint rules.

Alternatives:
- **Biome**: one fast tool for both jobs. Rejected for now because of weaker Next.js integration and because ESLint's custom rules are the mechanism the project plans to use later to turn conventions into automated rules (`TASKS.md`, `deterministify`).
- **ESLint with Prettier as a plugin**: mixes two concerns and slows linting.

### 11. Root scripts

| Script | Runs |
|---|---|
| `dev` | `pnpm -r --parallel dev` (both apps, output prefixed by package) |
| `test` | `pnpm -r test` (each app runs `vitest run`) |
| `lint` | `eslint .` |
| `format` | `prettier --write .` |
| `format:check` | `prettier --check .` |
| `typecheck` | `pnpm -r typecheck` (each app runs `tsc --noEmit`) |

Alternatives for `dev`:
- **`concurrently` or `npm-run-all`**: an extra dependency for something pnpm already does.

### 12. Ports

Web on `3000` (Next.js default) and API on `3001` (default, overridable with `PORT`). The web app does not call the API yet, so CORS is not configured. It becomes a decision in the change that first connects them.

### 13. Environment pinning

- `engines.node` set to `>=22` and a `.nvmrc` with `22`.
- `packageManager` set to the installed pnpm 9 version.
- The lockfile (`pnpm-lock.yaml`) is committed.

Alternative: no pinning. Rejected, because contributors and agents would drift between versions.

### 14. Housekeeping

- `.gitignore` gains `.next/`, `dist/`, `coverage/` and `*.tsbuildinfo` if not already covered.
- The README "Getting started" section lists the real commands once they work.

## Security implications

The scaffold exposes one unauthenticated, read-only route and reads one environment variable. The attack surface is minimal.

Constraints from the project context that apply:
- **Validate at the boundary**: `PORT` is validated at startup and an invalid value stops the process.
- **Secrets**: none exist yet. `.env` files are already ignored by git. No code reads or logs secrets.
- **Core stays domain-independent**: nothing in this change contains domain logic.
- **Dependencies**: the lockfile is committed. Each dependency is chosen deliberately, and `pnpm install --frozen-lockfile` should be used when CI is added.

Constraints about agents, tools, external content, rooms and sandboxing do not apply to this change because none of those exist yet.

## Risks / Trade-offs

- **The API is not compiled** → Only `tsx` and a type check exist. A production build and start script are deferred to the change that introduces deployment. This may mean small rework (switching module resolution or adding a bundler). It is accepted to keep this change minimal.
- **ESLint flat config with the Next.js plugin can be awkward** → Keep the Next.js rules in a scoped override. If it still causes friction, give the web app its own config instead of changing the whole setup.
- **Tooling versions move fast** → The lockfile fixes versions. Versions are recorded when installed, not in this design.
- **No CI** → Regressions are caught only locally for now. Accepted. Adding CI is a separate change.
- **`pnpm -r --parallel dev` mixes logs** → pnpm prefixes each line with the package name. If it becomes hard to read, add a process runner later.
- **Port clash on a developer machine** → The API port is configurable. The web port can be set with Next.js's `-p` option.

## Open Questions

- Whether to add a pre-commit hook (for example lint and format on staged files). Deferred until there is code and the `deterministify` evaluation in `TASKS.md`.
- Whether `engines.node` should be an exact version or a range. A range is assumed until it causes a problem.
