---
name: clean-code-typescript
description: Clean, readable and safe TypeScript at the language level: types, functions, naming, async code and errors. Use when writing or changing any TypeScript code in this project, in the API or the web app.
---

# Clean code in TypeScript

This skill is about the language. For how to structure the API or the web app, see `node-api-practices` and `nextjs-react-practices`. For module and interface design, see `design-patterns-solid`.

Match the surrounding code first. If it conflicts with this skill, follow the surrounding code and flag the conflict.

## Types

- Use strict mode. No `any`. Use `unknown` and narrow it. A `catch` variable is `unknown`.
- Do not use `as` or the non-null `!` to silence the compiler. Fix the type or handle the missing value.
- Give exported functions explicit return types.
- Model states with discriminated unions, not with several optional fields. Check them exhaustively with a `never` default so a new case fails at compile time.
- Use unions of string literals instead of `enum`.
- Derive types instead of writing them twice: from a schema, or from a value with `as const` and `typeof`. Use `satisfies` to check a value against a type without widening it.
- Mark data that must not change as `readonly`.
- Use `import type` for imports that are only types.
- Avoid `Function`, `object` and `{}` as types. Be specific.

## Functions and modules

- One reason to change per function and per module. If you need "and" to describe it, split it.
- Keep functions short and use early returns instead of deep nesting.
- Prefer pure functions. Keep side effects at the edges.
- Take an options object when a function has more than three parameters. Do not pass boolean flags that change what a function does. Write two functions.
- Use named exports. Use a default export only where the framework requires it, such as Next.js pages and layouts.
- An `index.ts` is the public face of one module. Do not create files whose only job is to re-export everything.
- No dead code, no commented-out code, no leftover `console.log`.

## Naming

- `camelCase` for variables and functions, `PascalCase` for types, classes and components, `UPPER_SNAKE_CASE` for constants. File names are in kebab-case.
- Name things by what they mean, not how they work. No abbreviations, and no `data`, `info` or `util`.
- Booleans read as a question: `isActive`, `hasAccess`, `canEdit`.
- No magic numbers or strings. Give them a name.
- Comments explain why, never what. If a comment explains what, rename or restructure.

## Async code

- Every promise is awaited, returned, or deliberately handled. Never leave one floating. Treat this as a rule even before the lint rule exists.
- Run independent work in parallel with `Promise.all`. Do not `await` inside a loop for work that does not depend on the previous step.
- Use `Promise.allSettled` when one failure must not cancel the others.
- Give outbound calls a timeout or an `AbortSignal`.
- Do not mark a function `async` if it never awaits.

## Errors

- Never swallow an error. Handle it, or let it propagate with context: `new Error("message", { cause: error })`.
- Throw `Error` objects, never strings. Use specific error types so callers can tell failures apart.
- Fail fast on invalid state and invalid configuration.

## Before you finish

- Does every new function have one clear job and a name that says it?
- Is there any `any`, `as` or `!` that you could remove?
- Is every promise awaited or handled?
- Are errors and edge cases handled, not ignored?
- Did you add only what the task asked for?
- Did the formatter, the linter and the type check pass?
