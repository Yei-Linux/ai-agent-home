# Design

## Context

The API (`apps/api`) is a Fastify service with one route, registered without a prefix, and a `loadConfig(env)` function that validates `PORT`. The web app (`apps/web`) starts with plain `next dev`. The root `pnpm dev` runs both through `pnpm -r --parallel dev`, so each app starts with its own folder as the working directory. Next.js reads `PORT` as the default of `--port`, so one `PORT` in the shell moves both apps. See `proposal.md` for the motivation and the specs for the required behavior.

Facts checked while planning:

- Next.js cannot read `PORT` from a `.env` file, because the HTTP server boots before env files load. This is stated in the documentation of the installed version (16.5.1). The port must be known before `next dev` starts.
- Node 22 has `process.loadEnvFile(path)`. It loads values into `process.env` **without overriding** variables that already exist, and it throws an error with code `ENOENT` when the file is missing. Both were tested.
- `tsx` forwards `--env-file-if-exists` to Node and the file value is used, but when the file is missing Node prints a notice twice on every start. That motivated loading the file from code.

## Goals / Non-Goals

**Goals:**
- One place that applies the `/api` prefix, so later routes get it without extra work.
- Each app reads its own optional settings file, with the shell taking precedence.
- A web port that no `PORT` in the shell can change.

**Non-Goals:**
- A shared configuration package.
- Reloading the API when its settings file changes.
- Settings other than ports. Secrets, the database and provider keys come with their own changes.

## Decisions

### 1. Apply the prefix when registering the routes

`app.ts` defines `const API_PREFIX = "/api"` and registers the health routes with `{ prefix: API_PREFIX }`. Every later module registers the same way.

Alternatives:
- **Write `/api` in each route path**: easy to forget in one route, and hard to change later.
- **A rewrite hook that adds the prefix to incoming requests**: hides the real route paths from the code and from the tests.
- **Leave the prefix to a reverse proxy**: nothing runs a proxy yet, and the API should be correct on its own.

The existing file `routes/health.ts` stays where it is. The structure of `node-api-practices` applies to new modules, and the existing code is not moved as a side effect.

### 2. Load the API settings file from code

A small module `src/env-file.ts` exports `loadEnvFileIfPresent(path)`. It calls `process.loadEnvFile(path)`, ignores only the missing-file error and rethrows anything else. `server.ts` calls it once, before `loadConfig()`, with the path of `apps/api/.env` resolved from the file location (`new URL("../.env", import.meta.url)`), so it works from any working directory.

`config.ts` is unchanged: it still reads and validates `PORT` from `process.env`.

Alternatives:
- **The Node flag `--env-file-if-exists=.env` in the `dev` script**: needs no code and works through `tsx`, but prints a notice twice on every start when the file is missing, which is the normal state of a fresh clone. It also hides where settings come from inside `package.json`.
- **The `dotenv` package**: a new dependency for something Node already does.
- **Reading and parsing the file by hand**: more code and more room for bugs.

The shell wins over the file because `process.loadEnvFile` does not override existing variables. That is the behavior the specs ask for.

### 3. Resolve the web port in a TypeScript start script

Next.js needs the port before it starts, so the web app starts through a small script, `scripts/dev.ts`, run with `tsx`:

1. Load `apps/web/.env.local` with the same helper idea (ignore a missing file).
2. Call `resolveWebPort(process.env)` from `scripts/web-port.ts`, a pure function that reads `WEB_PORT`, defaults to `3000`, and throws a clear error naming `WEB_PORT` for an invalid value.
3. Start `next dev` with `spawn("next", ["dev", "-p", String(port)], { stdio: "inherit" })`, passing the arguments as an array and without a shell. Forward `SIGINT` and `SIGTERM` to the child and exit with its exit code.

The `dev` script becomes `tsx scripts/dev.ts`. `tsx`, already used by the API, becomes a dev dependency of the web app.

The explicit `-p` is what keeps a `PORT` exported in the shell from changing the web app, because a flag wins over the environment default.

Alternatives:
- **`next dev -p ${WEB_PORT:-3000}` in the script**: does not read `.env.local`, and the shell expansion does not work on every platform.
- **`dotenv-cli` or `cross-env` plus shell expansion**: two more dependencies and it still needs a shell.
- **Document only `-p`, with no settings file**: does not meet the request for a per-app settings file.
- **`PORT` in `.env` or `next.config.ts`**: impossible, because the server boots before either is read.
- **Plain `.mjs` scripts with no `tsx`**: avoids a dependency, but gives up types and needs an ESLint override to declare Node globals. The script is small, and the project writes TypeScript.

Starting the child without a shell and validating the port as an integer before use means a value such as `3000; rm -rf /` is rejected and can never reach a command line.

### 4. Variable names

The API keeps `PORT`, the name hosting platforms usually set. The web app uses `WEB_PORT`, which Next.js does not read by itself, so no stray `PORT` can move it.

Alternative: `API_PORT` and `WEB_PORT` as a symmetric pair. It changes the existing API setting and the `api-health` spec for no practical gain.

### 5. File names and what git tracks

| App | Real file (ignored) | Committed example |
|---|---|---|
| API | `apps/api/.env` | `apps/api/.env.example` |
| Web | `apps/web/.env.local` | `apps/web/.env.example` |

`.env.local` is the Next.js convention for local values. The root `.gitignore` already ignores `.env` and `.env.*` and keeps `.env.example`. The tasks include a check that `.env.local` is ignored and the examples are not. The examples hold only ports.

### 6. Accept a small duplication

The API validates `PORT` in `config.ts` and the web app validates `WEB_PORT` in `web-port.ts`, with the same rule and the same style of message. The two apps share no code yet. A `packages/shared` package is created when two apps first need to share something, and a few lines of port validation do not justify it. If a third setting needs the same treatment, revisit this.

### 7. Tests

- **API:** update the existing tests to `/api/health`. Add a test that `GET /health` answers `404`. Add `env-file.test.ts`: values load from a file, an existing variable is not overridden, a missing file is fine, and an unrelated error is not hidden. Keep the `config.test.ts` cases.
- **Web:** `web-port.test.ts` for the default, a valid value, invalid values and that `PORT` is ignored.
- **Manual:** run `pnpm dev` and check the scenarios about ports and the shell, which need real processes.

## Security implications

The change handles ports only. No secret is read, logged or committed, and `.env` files stay ignored. The start script passes arguments as an array and never builds a shell command, and it validates the port before using it. The examples contain only safe values.

Constraints from the project context that apply: validate input at the boundary (both port values are validated at startup and refuse to start when invalid), and never commit secrets. The Next.js development server still listens on all interfaces, as before. That is unchanged and is a decision for the deployment change.

The constraints about agents, tools, external content, rooms and sandboxing do not apply, because none of those exist yet.

## Risks / Trade-offs

- **`next` is found through the `PATH` that `pnpm` sets** → The script is meant to run through `pnpm dev`. Running it directly may not find `next`. The README says to use `pnpm`.
- **Changing a settings file needs a restart** → `tsx watch` does not watch `.env`. Documented, and out of scope.
- **`process.loadEnvFile` changes the global environment** → It runs once at startup, before the configuration is read.
- **Windows is not covered** → Starting `next` without a shell can fail there. The project is developed on macOS and Linux. Revisit if Windows becomes a target.
- **Anything that calls `GET /health`** → Nothing does today. A later deployment change may add an unprefixed path for platform health probes.
- **`WEB_PORT` also reaches the Next.js app** → Next loads `.env.local` itself, so the value is visible to server code. It is not public, because it has no `NEXT_PUBLIC_` prefix.

## Open Questions

- Whether the deployment change needs an unprefixed health path for platform probes. It does not change this change's specs and can wait.
