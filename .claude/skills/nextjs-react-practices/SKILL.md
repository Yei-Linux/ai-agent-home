---
name: nextjs-react-practices
description: Practices for building the Next.js and React web app. Use when working on pages, components, state, data fetching or styling in apps/web.
---

# Next.js and React practices

## Server and client

- Use Server Components by default. Add `'use client'` only to the smallest component that needs interactivity, state or browser APIs.
- Fetch data on the server when possible. Avoid fetch waterfalls: start independent requests together.
- Never put secrets in client code. Only values meant to be public may use the public environment prefix.
- Load heavy client-only code (the 3D scene, editors) with dynamic imports so it does not slow the first page.

## Components

- Keep components small and focused. One component, one job.
- Props are the contract. Type them and keep them minimal.
- Prefer composition over big components with many flags.
- Separate presentation from logic. Put reusable logic in hooks.
- Keep Workspace components behind the registry: validated props, declared events, no arbitrary code from agents.

## State

- Start with local state. Lift it only when two components need it.
- Server data belongs to a data-fetching layer with caching, not to hand-written effects.
- Do not mirror server state in global stores. Use a global store only for real client-side state.
- Avoid `useEffect` for things that can be computed during render or handled in an event.

## Quality

- Use semantic HTML. Every interactive element works with the keyboard and has an accessible name.
- Provide loading and error states for every async view. Use the framework's loading and error boundaries.
- Check color contrast and focus visibility.
- Use the framework's image and font optimizations.
- Memoize only after measuring a problem.

## Contracts

- Take shared types and schemas from the shared contracts. Do not redefine them in the web app.
- Validate data that comes from the API or from agents before rendering it.
- Treat anything that came from an agent or an external source as untrusted. Never render it as raw HTML.

## Structure

- Group by feature. Keep a feature's components, hooks and tests together.
- Keep route files thin. They compose feature components.

## Before you finish

- Does it work with the keyboard only?
- Are loading, empty and error states handled?
- Is anything heavy loaded on the first page that does not need to be?
- Did the formatter, the linter, the type check and the tests pass?
