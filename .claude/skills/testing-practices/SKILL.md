---
name: testing-practices
description: Practices for writing reliable tests mapped to OpenSpec scenarios, with how to test each layer of the API and the web app using Vitest. Use when writing, running or reviewing tests for the API, the web app or the agent runtime.
---

# Testing practices

## Start from the specs

- Every scenario in the change's specs is a candidate test. Name the test after the requirement it verifies.
- Cover the scenarios first, then the edge cases and error paths.
- Report which scenarios are covered and which are not.

## Test each layer

| Layer | How | Notes |
|---|---|---|
| Service | Unit test with a fake repository | Rules, errors, and authorization in both the allowed and the denied case |
| Routes | `app.inject()` with a fake service, or the real service with a fake repository | Status codes, response shape, validation errors. No open port |
| Repository | Integration test against a real test database | No mocks here. Each test isolated (rolled-back transaction or clean schema) |
| React components | React Testing Library, queried by role and visible text | Behavior the user sees. Mock the feature's `api.ts`, never the network |
| Hooks | `renderHook` | Only hooks with real logic |
| Pages | Thin on purpose, no unit tests | Check by running the app |
| Agent runtime | A fake model with scripted outputs | Steps run in order, limits are enforced, invalid output is rejected |
| End-to-end | Few, critical user paths only | The tool is not chosen yet. Do not add one without the design |

## What to test

```
many   unit tests        pure logic, fast, no I/O
some   integration tests the database, the runtime with fake providers
few    end-to-end tests  critical user paths only
```

- Test behavior, not implementation. A refactor that keeps behavior should not break tests.
- Cover failure paths: invalid input, missing permissions, timeouts, provider errors.
- Cover security cases explicitly: room isolation, rejected unauthorized access, rejected invalid input, external content not treated as instructions, secrets not exposed. Name those tests so they are easy to find.

## Vitest

- Tests are `*.test.ts` or `*.test.tsx`, in the app's `test/` folder, which mirrors `src/` (or the app's source folders). Test helpers go in `test/support/`. A test file is named after the file it covers. Run them with `pnpm test`.
- Write one test per spec scenario at the lowest layer that can show it. Do not repeat the same check in the service, the route and the repository. Always keep the security and isolation tests.
- Pass dependencies in and use plain fakes. Use `vi.fn()` for spies. Use `vi.mock` only for a module boundary you cannot inject.
- Control time with fake timers. Never wait with a real `sleep` or a fixed `setTimeout`. In component tests, wait for the thing to appear with `findBy` queries.
- Use `it.each` for a table of similar cases.
- Restore mocks and timers after each test.
- Use a snapshot only for small, stable, readable output. Never use one instead of asserting behavior.

## Reliability

- Tests are deterministic. No dependence on real time, randomness, the network or order.
- Never call real model providers, search or scraping services in tests. Use fakes that return fixed outputs.
- Test Tool and Provider implementations against the same contract tests, so any new one proves it follows the interface.
- Do not fix flaky tests with retries. Find the cause.
- Each test sets up its own data and cleans up after itself.

## Structure and naming

- Arrange, act, assert. One reason for a test to fail.
- Name a test as what it does and when: `rejects a room request from another user`. A failing test should explain what broke from its name.
- Build test data with small helpers that have sensible defaults, and override only what the test cares about. Do not copy large objects between tests.
- Keep tests short and readable.

## Decisions you do not make alone

Do not add a test library, an end-to-end tool, a mocking library or a coverage threshold without the change's `design.md` saying so.

## Honesty

- Do not report something as verified if you did not run it.
- If a test fails, report the exact output. Do not weaken the test to make it pass.
- If you find a bug, report it. Do not fix production code when your task is testing.
- Coverage numbers are a signal, not a goal. A covered line that asserts nothing is worth nothing.
