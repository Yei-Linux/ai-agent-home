# Current React and Next.js practices

Written for React 19.3 and Next.js 16.5, the versions installed in this project. Read it when writing components, forms, mutations, caching or navigation.

Some items below are decisions, not defaults. Do not enable a feature marked "decision" unless the change's `design.md` says so.

For Next.js details, the documentation of the installed version is in `node_modules/next/dist/docs/` (inside `apps/web`). Prefer it over memory, because Next.js changes between versions.

## React 19

- **Forms and Actions:** pass a function to `<form action={...}>`. Use `useActionState` for the form state and for expected errors, `useFormStatus` inside a child to read the pending state, and `useOptimistic` for optimistic updates. Wrap other async updates in `startTransition`.
- **`use`:** reads a promise passed down from a Server Component, or a context, and works with `<Suspense>`. Unlike other hooks it can be called inside a condition.
- **`ref` is a normal prop** on function components. Do not use `forwardRef` in new code.
- **Context:** render `<MyContext value={...}>` directly. Do not write `.Provider` in new code.
- **Document metadata:** in this app use the Next.js Metadata API, not `<title>` tags inside components.

## React 19.2 and 19.3

- **`useEffectEvent`:** for logic that belongs to an event but is called from an Effect (for example showing a notification with the latest theme when a connection opens). It stays out of the dependency array and is only called from inside Effects. Never use it only to silence a lint warning.
- **`<Activity>`:** hides a part of the UI and restores it with its state. Hidden children have their effects cleaned up. Useful for Workspace panels and tabs that must keep their state. Effects must therefore clean up after themselves and be safe to run again.
- **`<ViewTransition>`** (stable in 19.3): animates elements that enter, leave or move, when the change happens inside `startTransition` or a Suspense reveal. Optional polish, not a requirement.
- **Fragment refs** (stable in 19.3): attach focus, observers or listeners to a group of siblings without adding a wrapper element.
- **Context from Server Components** (19.3): a Server Component can render a context that a client module exports, so a wrapper component is not needed just to pass server data down.
- **`browser()`** (19.3): for a component that only works in the browser, `use(browser())` inside a Suspense boundary skips server rendering. Prefer it over a `mounted` flag set in an Effect.

## React Compiler

The React Compiler is stable. It memoizes components automatically at build time.

- Write code that follows the Rules of React: pure rendering, no mutation of props or state, hooks only at the top level. The compiler depends on them, and the `react-hooks` lint rules (already in `eslint-config-next`) catch violations. Keep those rules on.
- **Decision:** turning it on means adding `babel-plugin-react-compiler` and `reactCompiler: true` in `next.config.ts`. It is not enabled yet.
- Once enabled, do not add `useMemo`, `useCallback` or `React.memo` by default. Keep them for an explicit need, such as a memoized value used as an Effect dependency.
- Until it is enabled, still do not memoize without measuring a problem.

## Next.js 16

- **Request APIs are async.** `params`, `searchParams`, `cookies()` and `headers()` must be awaited.
- **Dynamic by default, caching is explicit.** With Cache Components, the `use cache` directive chooses what to cache. **Decision:** it is enabled with `cacheComponents` in `next.config.ts` and is not enabled yet. Do not use `use cache` or change the caching settings without the design. Never put user-specific data in a shared cache.
- **`proxy.ts` replaces `middleware.ts`.** Keep it thin. It is not a security boundary: authorize in the API, and inside every mutation.
- **Streaming:** put slow data behind `<Suspense>` or `loading.tsx`, and fetch independent data in parallel.
- **Errors:** model expected errors (validation, not found, conflicts) as returned values and show them with `useActionState`. Use `error.tsx` and `global-error.tsx` for unexpected errors, and `notFound()` with `not-found.tsx` for missing resources.
- **Server Actions**, if the design chooses them: treat each one as a public endpoint. Verify authentication and authorization inside every action, validate all input, return expected errors as values, and revalidate after mutating.
- **Route Handlers** are for client components that need the backend. Do not call a Route Handler from a Server Component. Fetch directly instead.
- **Data access:** keep calls that use secrets or cookies in a small server-only layer marked with `import "server-only"`. Pass client components only the fields they need, because props are sent to the browser.
- **Built-ins:** use `next/link`, `next/image`, `next/font` and `next/script`. `eslint-config-next` already includes accessibility rules.
- **Environment:** only variables prefixed with `NEXT_PUBLIC_` reach the browser. `.env*` files are never committed.
- **Navigation state:** with Cache Components, Next.js keeps recently visited routes hidden with `<Activity>`, so their state is preserved and their effects are cleaned up. Write effects that can stop and start again.

## Sources

- React 19.3: https://react.dev/blog/2026/09/09/react-19-3
- React 19.2: https://react.dev/blog/2025/10/01/react-19-2
- React Compiler: https://react.dev/learn/react-compiler/introduction
- Next.js 16: the documentation shipped with the installed package (`node_modules/next/dist/docs/`), in particular the production checklist, the guides on data security and the caching and `reactCompiler` references.
