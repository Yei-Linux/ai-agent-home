# Tasks

Owners in parentheses are suggestions for who implements each group. Groups 2 and 3 touch different directories and can run in parallel once group 1 is done. Run `pnpm install` once at the end of a parallel step, so two agents do not write the lockfile at the same time.

## 1. Workspace root (main session)

- [x] 1.1 Create the root `package.json` (private, `packageManager` pinned to the installed pnpm 9 version, `engines.node` `>=22`) and `pnpm-workspace.yaml` listing `apps/*`; verify `pnpm install` runs at the root without errors
- [x] 1.2 Add `.nvmrc` with `22` and extend `.gitignore` with `.next/`, `dist/`, `coverage/` and `*.tsbuildinfo`; verify the entries are present and `node_modules/` stays ignored
- [x] 1.3 Add `tsconfig.base.json` with `strict` enabled; verify it parses with `pnpm exec tsc -p tsconfig.base.json --showConfig`
- [x] 1.4 Add root dev dependencies (TypeScript, ESLint, typescript-eslint, Prettier); verify `pnpm exec tsc --version`, `pnpm exec eslint --version` and `pnpm exec prettier --version` all print a version
- [x] 1.5 Add `eslint.config.mjs` (flat config with typescript-eslint, ignoring build output) and the Prettier config with an ignore file; verify `pnpm exec eslint .` and `pnpm exec prettier --check .` both exit 0 on the current repository

## 2. API app (api-developer)

- [x] 2.1 Create `apps/api` as `@ai-agent-house/api` (ESM) with a `tsconfig.json` extending the base (`moduleResolution` `Bundler`, `noEmit`), and add Fastify, `tsx` and Vitest; verify `pnpm --filter @ai-agent-house/api typecheck` passes
- [x] 2.2 Implement `src/config.ts` that reads `PORT`, defaults to `3001` and throws a clear error for an invalid value, with unit tests for the default, a custom port and an invalid port; verify `pnpm --filter @ai-agent-house/api test` passes
- [x] 2.3 Implement `buildServer()` in `src/app.ts` and `GET /health` in `src/routes/health.ts`, with tests using `inject()` for status `200`, the body `{"status":"ok"}`, the JSON content type, repeated calls and a `404` on an unknown route; verify the tests pass
- [x] 2.4 Implement the `src/server.ts` entrypoint and the `dev` (`tsx watch`), `test` (`vitest run`) and `typecheck` scripts; verify `pnpm --filter @ai-agent-house/api dev` answers `curl http://localhost:3001/health` with `{"status":"ok"}`, and that starting with `PORT=abc` exits non-zero with a message that names `PORT`

## 3. Web app (web-developer)

- [x] 3.1 Create `apps/web` as `@ai-agent-house/web` with Next.js (App Router) and TypeScript, a `tsconfig.json` extending the base, and the `dev`, `test` and `typecheck` scripts; verify `pnpm --filter @ai-agent-house/web typecheck` passes
- [x] 3.2 Implement the home page (`app/page.tsx` and the minimal layout) that shows "Hello World" and does not call the API, with a Vitest test (React Testing Library, `jsdom`) that asserts the text; verify `pnpm --filter @ai-agent-house/web test` passes
- [x] 3.3 Add the ESLint override for the web app with `eslint-config-next`; verify `pnpm exec eslint .` still exits 0 with the web app included
- [x] 3.4 Verify `pnpm --filter @ai-agent-house/web dev` serves `http://localhost:3000/` with status `200` and "Hello World", and that it still does so while the API is stopped

## 4. Root scripts and integration (main session)

- [x] 4.1 Add the root scripts `dev`, `test`, `lint`, `format`, `format:check` and `typecheck` as defined in the design; verify each of `pnpm test`, `pnpm lint`, `pnpm format:check` and `pnpm typecheck` exits 0 from the root
- [x] 4.2 Verify the failure paths: introduce a temporary failing test, a lint violation and a type error one at a time, and verify `pnpm test`, `pnpm lint` and `pnpm typecheck` each exit non-zero and name the file; revert each change afterwards
- [x] 4.3 Verify `pnpm dev` from the root starts both apps, with `http://localhost:3000/` showing "Hello World" and `http://localhost:3001/health` returning `{"status":"ok"}`
- [x] 4.4 Verify a clean install: remove `node_modules` and run `pnpm install --frozen-lockfile`, then confirm `pnpm test` still passes
- [x] 4.5 Update the "Getting started" section of `README.md` with the real commands; verify the documented commands run as written
- [x] 4.6 Verify every scenario in the three specs has a test or a recorded manual check, and review the change inline; verify no open blocking findings. The `tester` and `code-reviewer` agents are not used here because the change is too small to justify them. They are exercised in the next change. See the verification record below.
- [x] 4.7 Verify the design's security constraints: the only route is `GET /health`, no secrets or `.env` files are committed, `PORT` is validated at startup, and `git status` shows no generated files

## Verification record

Scenario coverage. "Test" is an automated test, "Manual" is a command run and checked during this change.

| Spec | Scenario | Evidence |
|---|---|---|
| api-health | Service is running | Test (`app.test.ts`), Manual (`curl`, 3.4 and 4.3) |
| api-health | No credentials needed | Test |
| api-health | Repeated calls | Test |
| api-health | Undefined route | Test, Manual (`curl` returned 404) |
| api-health | Default port | Test (`config.test.ts`), Manual (API answered on 3001) |
| api-health | Custom port | Test, Manual (`PORT=4000`, API answered on 4000) |
| api-health | Invalid port | Test, Manual (`PORT=abc` exited 1 and named `PORT`) |
| web-home | Visiting the home page | Test (`page.test.tsx`), Manual (`curl` returned 200 with "Hello World") |
| web-home | API is not running | Manual (3.4, API stopped) |
| workspace-tooling | Fresh clone | Manual (4.4, clean `pnpm install --frozen-lockfile`) |
| workspace-tooling | Run a command for one app | Manual (`pnpm --filter ...` used throughout) |
| workspace-tooling | Development start | Manual (4.3) |
| workspace-tooling | All tests pass / A test fails | Manual (4.1 and 4.2) |
| workspace-tooling | Code follows the rules / Lint violation | Manual (4.1 and 4.2) |
| workspace-tooling | Type error / No type errors | Manual (4.1 and 4.2) |
| workspace-tooling | `format:check` fails on a violation | Manual (temporary badly formatted file, exit 1) |

Inline review notes:

- Only route is `GET /health`. No `.env` files and no secret-like strings in the source.
- Generated files (`.next/`, `next-env.d.ts`, `tsconfig.tsbuildinfo`, `apps/web/AGENTS.md`) are ignored by git.
- The API binds to `localhost` only. The Next.js development server listens on all interfaces by default (`*:3000`). This is acceptable for development and is worth revisiting at deployment.
- Known limitation: `PORT` is read by both Next.js and the API, so it must be set only for the API (documented in the README).

## Workflow follow-up

- Archive the change after review so the specs `api-health`, `web-home` and `workspace-tooling` move to `openspec/specs/`.
- Update `TASKS.md`: mark the project-scaffold tasks as done.
