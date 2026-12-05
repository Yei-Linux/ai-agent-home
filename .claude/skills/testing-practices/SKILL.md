---
name: testing-practices
description: Practices for writing reliable tests mapped to OpenSpec scenarios. Use when writing, running or reviewing tests for the API, the web app or the agent runtime.
---

# Testing practices

## Start from the specs

- Every scenario in the change's specs is a candidate test. Name the test after the requirement it verifies.
- Cover the scenarios first, then the edge cases and error paths.
- Report which scenarios are covered and which are not.

## What to test

```
many   unit tests        pure logic, fast, no I/O
some   integration tests API with a real test database, runtime with fake providers
few    end-to-end tests  critical user paths only
```

- Test behavior, not implementation. A refactor that keeps behavior should not break tests.
- Cover failure paths: invalid input, missing permissions, timeouts, provider errors.
- Cover security cases explicitly: room isolation, rejected unauthorized access, rejected invalid input, external content not treated as instructions, secrets not exposed.

## Reliability

- Tests are deterministic. No dependence on real time, randomness, the network or order.
- Never call real model providers, search or scraping services in tests. Use fakes that return fixed outputs.
- For the agent runtime, test the workflow with a fake model that returns scripted outputs. Assert the steps run in order, limits are enforced and invalid outputs are rejected.
- Test Tool and Provider implementations against the same contract tests, so any new one proves it follows the interface.
- Do not fix flaky tests with retries. Find the cause.
- Each test sets up its own data and cleans up after itself.

## Structure

- Arrange, act, assert. One reason for a test to fail.
- Keep tests short and readable. A failing test should explain what broke from its name.
- Use small builders or fixtures for test data. Do not copy large objects between tests.

## Honesty

- Do not report something as verified if you did not run it.
- If a test fails, report the exact output. Do not weaken the test to make it pass.
- If you find a bug, report it. Do not fix production code when your task is testing.
- Coverage numbers are a signal, not a goal. A covered line that asserts nothing is worth nothing.
