---
name: clean-code-typescript
description: Clean, maintainable and scalable TypeScript conventions. Use when writing or changing any TypeScript code in this project, in the API or the web app.
---

# Clean code in TypeScript

Apply these when writing code. Match the surrounding code first. If it conflicts with this skill, follow the surrounding code and flag the conflict.

## Types

- Use strict mode. No `any`. Use `unknown` and narrow it.
- Derive types from schemas instead of writing the type and the schema twice.
- Give exported functions explicit return types.
- Model states with discriminated unions, not with several optional fields.
- Do not use type assertions (`as`) to silence the compiler. Fix the type.

## Functions and modules

- One reason to change per function and per module. If you need "and" to describe it, split it.
- Keep functions short. Use early returns instead of deep nesting.
- Prefer pure functions. Isolate side effects at the edges.
- Name things by what they mean, not how they work. No abbreviations, no `data`, `info`, `util`.
- No magic numbers or strings. Name them as constants.
- No dead code, no commented-out code, no leftover `console.log`.
- Comments explain why, never what. If a comment explains what, rename or restructure.

## Errors

- Never swallow an error. Handle it, or let it propagate with context.
- Use specific error types so callers can tell failures apart.
- Fail fast on invalid state and invalid configuration.

## Structure for scale

- Depend on interfaces, not implementations. Tool and Provider are interfaces on purpose. Concrete services plug in behind them.
- Dependencies point inward: domain logic never imports infrastructure code (database, HTTP, SDKs).
- No circular imports.
- Do not abstract before the third repetition. Duplicate twice, abstract on the third.
- Validate configuration once at startup and pass it in. Do not read environment variables all over the code.
- Keep modules small and cohesive. Group by feature, not by file type, once a feature has more than a couple of files.

## Before you finish

- Does every new function have one clear job?
- Would a new teammate understand the names without opening the implementation?
- Are errors and edge cases handled, not ignored?
- Did you add only what the task asked for?
- Did the formatter, the linter and the type check pass?
