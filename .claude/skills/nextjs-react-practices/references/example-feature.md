# Example feature: room

Read this before writing a new feature. It shows the **structure**: which files a feature has and what each one holds. The code is the real `room` feature of `apps/web`. For the **style** of the code (no comments, components of 25 lines or fewer, state in hooks, constants and helpers in files), read `good-code-example.md` in this folder. Adapt both to the change's `design.md`.

Imports are relative. The `@/` path alias is not configured. The first change that needs it must add it to `tsconfig.json` and to the Vitest config.

## Files

```
apps/web/
├── app/room/
│   └── page.tsx
├── features/room/
│   ├── index.ts
│   ├── api.ts
│   ├── types.ts
│   ├── constants.ts
│   ├── helpers.ts
│   ├── components/
│   │   ├── room-view.tsx
│   │   ├── agent-chat.tsx
│   │   ├── message-list.tsx
│   │   ├── message-form.tsx
│   │   └── room-notice.tsx
│   └── hooks/
│       ├── use-agent-chat.ts
│       └── use-message-draft.ts
├── lib/
│   ├── api-client.ts
│   ├── api-constants.ts
│   ├── api-errors.ts
│   ├── api-parsers.ts
│   ├── api-paths.ts
│   └── api-types.ts
└── test/
    ├── app/room/page.test.tsx
    ├── features/room/components/room-view.test.tsx
    ├── lib/api-client.test.ts
    └── support/fake-transport.ts
```

Every component has its own CSS Module next to it. The tests are not next to the code: they mirror the source under `test/`, and the fakes they share are in `test/support/`.

## lib/api-client.ts

The only place that knows the base URL and how API errors look. A class, because it is a service with dependencies: the base URL, `fetch` and the timeout come in through the constructor, so a test can pass a fake.

```ts
export class ApiClient implements RoomReader {
  constructor(
    private readonly baseUrl: string,
    private readonly fetchFn: typeof fetch = fetch,
    private readonly timeoutMs: number = API_TIMEOUT_MS,
  ) {}

  listRooms(): Promise<Room[]> {
    return this.getItems(ROOMS_PATH, parseRoom);
  }

  private async getItems<T>(path: string, parse: (item: unknown) => T | undefined): Promise<T[]> {
    const response = await this.get(path);
    const items = await readItems(response);
    return items.map((item) => this.parseOrFail(parse, item));
  }

  private async get(path: string): Promise<Response> {
    const response = await this.send(path);
    if (response.status !== API_OK_STATUS) {
      throw new ApiRequestError(`${API_ERROR_STATUS} ${response.status}`);
    }
    return response;
  }
}
```

Each public method is one line, and the steps (`get`, `send`, `parseOrFail`) are private methods with one job. The error texts and the timeout are in `api-constants.ts`, the paths in `api-paths.ts`, and `ApiRequestError` in `api-errors.ts`. Forwarding the user's session to the API depends on the authentication change: do not invent it here.

## lib/api-parsers.ts

Data from the API is checked before it is used. Small functions, one per shape, and a parser returns `undefined` when the data is not what it expects.

```ts
export function parseRoom(value: unknown): Room | undefined {
  if (!isRecord(value) || typeof value.id !== "string" || typeof value.name !== "string") {
    return undefined;
  }
  return { id: value.id, name: value.name };
}
```

Replace this with a validation library if the design adds one.

## features/room/api.ts

The feature's calls to the API: the transport the chat uses, and the loading of the room. The steps of loading are small named functions, and a failure of the API becomes a state of the page, not an exception.

```ts
async function readFirstRoom(reader: RoomReader): Promise<LoadedRoom> {
  const [room] = await reader.listRooms();
  if (!room) {
    return { status: "empty" };
  }
  const agents = await reader.listAgents(room.id);
  const agentIds = agents.map((agent) => agent.id);
  const messages = await readMessagesByAgent(reader, room.id, agentIds);
  return { status: "ready", room, agents, messages };
}

export async function loadRoom(reader: RoomReader): Promise<LoadedRoom> {
  try {
    return await readFirstRoom(reader);
  } catch (error) {
    if (error instanceof ApiRequestError) {
      return { status: "unavailable" };
    }
    throw error;
  }
}
```

`loadRoom` receives the `RoomReader` interface, not the class, so a page test passes a few lines of fake.

## features/room/types.ts

States are a discriminated union, not several optional fields.

```ts
export type LoadedRoom =
  | { status: "ready"; room: Room; agents: Agent[]; messages: Record<string, UIMessage[]> }
  | { status: "empty" }
  | { status: "unavailable" };
```

## features/room/components/room-view.tsx

Presentational: it receives data as props and fetches nothing. It composes smaller components, and a name says what each condition means (`hasAgents`).

```tsx
export function RoomView({ room, agents, initialMessages, createTransport = createAgentTransport }: RoomViewProps) {
  const hasAgents = agents.length > 0;

  return (
    <main className={styles.room}>
      <h1 className={styles.title}>{room.name}</h1>
      {hasAgents ? (
        <AgentWorkspace
          roomId={room.id}
          agents={agents}
          initialMessages={initialMessages}
          createTransport={createTransport}
        />
      ) : (
        <p>{NO_AGENTS_TEXT}</p>
      )}
    </main>
  );
}
```

`RoomView` is a Server Component, so it has no `"use client"`. The components that use state or events (`AgentChat`, `MessageForm`) do, and they are the smallest that need it. Its optional `createTransport` prop only reaches the client as `undefined`: the default lives inside the client component, because a Server Component cannot pass a function to a Client Component. The chat itself is the model of how a component, its hooks and its pieces are split: see `good-code-example.md`.

## features/room/index.ts

What the rest of the app may import.

```ts
export { loadRoom } from "./api";
export { RoomNotice } from "./components/room-notice";
export { RoomView } from "./components/room-view";
```

## app/room/page.tsx

Thin: load, handle the states that have no room, compose. It reads the API on every request, so building the app never needs the API to be running.

```tsx
export const dynamic = "force-dynamic";

export default async function RoomPage() {
  const loaded = await loadRoom(getApiClient());

  if (loaded.status !== "ready") {
    return <RoomNotice kind={loaded.status} />;
  }
  return <RoomView room={loaded.room} agents={loaded.agents} initialMessages={loaded.messages} />;
}
```

In the current Next.js, `params` and `searchParams` are promises: a route with a dynamic segment awaits them (`const { roomId } = await params;`).

## loading.tsx and error.tsx

A route that loads data and shows no state of its own also has a loading state and an error state. The room page handles its states itself with `RoomNotice`, so it has neither. A new route usually needs both.

```tsx
export default function Loading() {
  return <p role="status">Loading...</p>;
}
```

```tsx
"use client";

export default function RouteError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert">
      <p>We could not load this page.</p>
      <button type="button" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
```

`error.tsx` is a client component because it has an event handler, which is the only reason for `"use client"` there. The message is generic on purpose: never show internal details to the user.

## Tests

Test behavior through roles and visible text, in `test/`, mirroring the source. The client is faked through the `RoomReader` interface or a fake `fetch`, never the network.

```tsx
it("shows that the Room could not be loaded when the API answers an error", async () => {
  client.current = fakeClient({
    listRooms: async () => {
      throw new ApiRequestError("The API answered with status 500");
    },
  });

  await renderPage();

  expect(screen.getByRole("alert").textContent).toContain("The Room could not be loaded");
  expect(screen.queryByText(/status 500/)).toBeNull();
});
```

A page is thin and its states are tested through the feature. Test the components and the hooks. Check the route by running the app.

## What to copy from this example

- The route only loads and composes. The work lives in `features/`.
- One API client in `lib/`, a class with its dependencies in the constructor, and validation of what comes back.
- States as a discriminated union, and a failure of the API turned into a state of the page.
- Presentational components that receive props, with `"use client"` only where a file needs it.
- Fixed texts and limits in `constants.ts`, never as literals in a component.
- Loading, error and empty states for every route that loads data, with generic messages.
- Semantic HTML and tests through roles, in `test/`.
