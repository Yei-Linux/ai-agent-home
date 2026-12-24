---
name: nextjs-react-practices
description: Practices for building the Next.js and React web app, including the feature-based structure, what each file holds, server and client components, data fetching from the API, Workspace components and how to build a feature. Use when working on pages, components, hooks, data fetching, state or styling in apps/web.
---

# Next.js and React practices

The goal is a web app that a person can read, change and trust months later, and that keeps working as screens and features grow. Follow the principles first. The layout below is the usual shape, not a closed list.

Read these when they apply:
- `references/example-feature.md`: a complete example feature. Read it before writing a new feature.
- `references/modern-practices.md`: current React 19.3 and Next.js 16 practices (Actions, `use`, `useEffectEvent`, `Activity`, React Compiler, caching, `proxy.ts`). Read it when writing components, forms, mutations, caching or navigation.

## Principles

- **Routes are thin:** files in `app/` compose and fetch. The real work lives in `features/`.
- **Server first:** components are Server Components by default. Add `"use client"` only to the smallest component that needs state, effects, events or browser APIs.
- **Feature first:** group code by feature, not by file type.
- **The API is the source of truth:** the web app shows and sends data. Business rules and authorization live in the API.
- **Contracts at the edge:** validate data that comes from the API or from agents before using it.
- **Boring is good:** small components, plain props, explicit code. Another developer should follow it without a guide.

## Typical layout

```
apps/web/
├── app/                      routes only (App Router)
│   ├── layout.tsx
│   ├── page.tsx
│   └── <route>/
│       ├── page.tsx
│       ├── loading.tsx
│       └── error.tsx
├── features/                 one folder per feature
│   └── <feature>/
│       ├── index.ts              public API of the feature
│       ├── api.ts                calls to the API for this feature
│       ├── schemas.ts            validation of data coming in
│       ├── types.ts
│       ├── components/           the feature's UI
│       └── hooks/                client hooks
├── components/               generic UI with no feature knowledge
└── lib/                      shared helpers: API client, env, formatting
```

This is a guide. Other folders are fine when the work calls for them, if they follow the same principles. Create only the folders and files the current change needs. Do not create empty files or folders ahead of need.

## What each file holds

| File | Holds | Must not hold |
|---|---|---|
| `app/**/page.tsx` | Fetch with the feature's `api.ts`, compose feature components, handle not found | Business logic, large JSX, styling details |
| `app/**/layout.tsx` | Shared shell and metadata | Data specific to one page |
| `loading.tsx`, `error.tsx`, `not-found.tsx` | The loading, error and missing states of a route | Logic |
| `features/<f>/api.ts` | Typed functions that call the API and validate the response | Rendering |
| `features/<f>/schemas.ts` | Validation of data coming from the API and from forms | Logic |
| `features/<f>/types.ts` | Types of the feature | Runtime logic |
| `features/<f>/components/` | The feature's UI. Mostly presentational, receiving data as props | Fetching, calls to the API |
| `features/<f>/hooks/` | Client hooks (`use-...`) with state or effects the UI needs | JSX |
| `features/<f>/index.ts` | What other code may import from the feature | Implementation details |
| `components/` | Generic UI (button, dialog, layout pieces) | Anything about a feature |
| `lib/` | API client, validated env, small helpers with specific names | A catch-all `utils` |

Naming: files in kebab-case (`room-card.tsx`), components in PascalCase, hooks start with `use`. Tests live in `apps/web/test/`, which mirrors the source folders (`test/features/room/room-card.test.tsx`), not next to the component. Read `references/good-code-example.md` for the code style: no comments, components of 25 lines or fewer, state in hooks and little nesting.

## Dependency rules

- `app/` may import from `features/`, `components/` and `lib/`.
- A feature imports another feature only through its `index.ts`.
- `components/` and `lib/` never import from `features/` or `app/`.
- Code that uses secrets or server-only APIs is never imported by a client component.
- No circular imports.

## How to build a feature

1. Read the change's specs and `design.md`, and the main specs in `openspec/specs/`.
2. Write the types and the validation of incoming data (the contract with the API).
3. Write `api.ts`: typed calls that return validated data.
4. Build the presentational components, with tests.
5. Add the interactive parts as client components, as small as possible.
6. Add the route: fetch in `page.tsx`, compose the components, add `loading.tsx` and `error.tsx`.
7. Check the empty, loading and error states, and the keyboard.
8. Run test, lint, typecheck and format check, and look at the page in the browser.

## Server and client

- `params`, `searchParams`, `cookies()` and `headers()` are async in this Next.js version. Await them.
- `ref` is a normal prop and context is rendered as `<Context value>`. Do not use `forwardRef` or `.Provider` in new code.
- Fetch data in Server Components. Start independent requests together to avoid waterfalls.
- A client component receives data as props whenever it can. Props that cross from a Server Component to a Client Component must be serializable: never a function. A seam that tests replace (a transport factory, a clock) takes its default inside the client component, and the server component only forwards it when it is given. A jsdom test does not cross that boundary, so check it by running the page.
- Never put secrets in client code. Only values meant to be public may use the public env prefix.
- Load heavy client-only code (the 3D scene, editors) with dynamic imports so it does not slow the first page.
- Treat data from the API, agents or any external source as untrusted. Never render it as raw HTML.

## Data from the API

- All calls go through one API client in `lib/`, which sets the base URL and turns error responses into a typed error.
- The API answers errors as `{ "error": { "code", "message" } }` and lists as `{ "items", "nextCursor" }`. See `node-api-practices`.
- Validate the response before using it. Do not trust the type alone.
- Do not store authentication tokens where scripts can read them (for example `localStorage`).
- Hiding a button is cosmetic. The API enforces authorization.

## State

- Start with local state. Lift it only when two components need it.
- Do not copy server data into a global store.
- Avoid `useEffect` for things that can be computed while rendering or handled in an event.

## Workspace components

- Workspace components are registered in a registry with a definition (id, props schema, events, permissions).
- Render only registered components, and validate their props against the schema before rendering.
- Never render HTML or run code that an agent provides.
- Components emit events that are validated. They never call agent operations directly.
- Agents ask for changes through validated UI actions. They never touch components directly.
- For the 3D scene, follow `r3f-3d-scene`.

## Keep it simple

- A component does one job. Keep a component to 25 lines, and split it into components or a hook when it grows.
- Props are the contract: typed, few and clear. Prefer composition over many boolean flags.
- Memoize only after measuring a problem. Do not add `useMemo`, `useCallback` or `React.memo` by default.
- Do not abstract before the third repetition.
- No comments. Names and structure explain the code.

## Decisions you do not make alone

Do not choose these, and do not add a new dependency, without the change's `design.md` saying so:

- The styling approach, UI component library, form library, data fetching or caching library, state library.
- How mutations are sent (Server Actions or calls to the API) and how the session is handled.
- A `@/` path alias. It is not configured yet.
- Turning on the React Compiler, Cache Components (`use cache`) or Server Actions. None is enabled yet. See `references/modern-practices.md`.
- Any new package. If a task needs one, stop and propose it, with alternatives, in `design.md`.

Until the design decides, keep styling minimal and fetch in Server Components.

## Existing code

Code that predates this structure stays where it is until a change moves it. Today `app/page.tsx` is a Hello World page. Do not relocate or rename existing files as a side effect of another task. Follow the principles in new code and mention a mismatch instead of fixing it silently.

## Quality

- Use semantic HTML. Every interactive element works with the keyboard and has an accessible name.
- Every async view has loading, empty and error states.
- Check color contrast and visible focus.
- Use the framework's image and font optimizations.
- Test behavior through roles and visible text, not implementation details. Mock the feature's `api.ts`, never the network. Keep pages thin so they need little testing.

## Before you finish

- Is the route thin, with the work in `features/`?
- Is every client component as small as possible, and is `"use client"` really needed?
- Is data from the API validated, with loading, empty and error states?
- Does it work with the keyboard only?
- Did you add a dependency, a layer or a global store that nobody asked for?
- Would someone new understand the feature without asking you?
- Did test, lint, typecheck and format check pass?
