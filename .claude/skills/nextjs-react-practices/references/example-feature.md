# Example feature: rooms

Read this before writing a new feature. It shows the shape, not the final code: adapt it to the stack and the decisions in the change's `design.md`. The validation library, the styling approach and how the session is handled are not decided yet, so the example uses hand-written validation and no styling.

Imports use the `@/` path alias. It is not configured yet. The first change that needs it must add it to `tsconfig.json` and to the Vitest config, or use relative imports.

## Files

```
app/rooms/[roomId]/
├── page.tsx
├── loading.tsx
└── error.tsx
features/rooms/
├── index.ts
├── types.ts
├── schemas.ts
├── api.ts
└── components/
    ├── room-summary.tsx
    └── room-summary.test.tsx
lib/
├── env.ts
└── api-client.ts
```

## lib/env.ts

Reads and validates the environment once. Server-only values are never exposed to the browser.

```ts
function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable ${name}`);
  }
  return value;
}

export const env = {
  API_URL: requireEnv("API_URL"),
};
```

## lib/api-client.ts

The only place that knows the base URL and how API errors look.

```ts
import { env } from "./env";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function apiGet<T>(path: string, parse: (data: unknown) => T): Promise<T> {
  // User-specific data is not cached. Caching is decided per route in the design.
  const response = await fetch(`${env.API_URL}${path}`, { cache: "no-store" });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ApiError(
      response.status,
      body?.error?.code ?? "UNKNOWN",
      body?.error?.message ?? "Request failed",
    );
  }

  return parse(await response.json());
}
```

Forwarding the user's session to the API depends on the authentication change. Do not invent it here.

## features/rooms/types.ts

```ts
export interface Room {
  id: string;
  name: string;
  createdAt: string;
}
```

## features/rooms/schemas.ts

Data from the API is checked before it is used.

```ts
import type { Room } from "./types";

export function parseRoom(data: unknown): Room {
  if (
    typeof data !== "object" ||
    data === null ||
    typeof (data as Room).id !== "string" ||
    typeof (data as Room).name !== "string" ||
    typeof (data as Room).createdAt !== "string"
  ) {
    throw new Error("Unexpected room response from the API");
  }
  return data as Room;
}
```

Replace this with the validation library chosen in the design, when there is one.

## features/rooms/api.ts

Typed calls for the feature. Pages and hooks use these, never `fetch` directly.

```ts
import { apiGet } from "@/lib/api-client";

import { parseRoom } from "./schemas";
import type { Room } from "./types";

export function getRoom(roomId: string): Promise<Room> {
  return apiGet(`/api/rooms/${encodeURIComponent(roomId)}`, parseRoom);
}
```

## features/rooms/components/room-summary.tsx

Presentational. It receives data as props and fetches nothing. It is a Server Component, so it has no `"use client"`.

```tsx
import type { Room } from "../types";

export function RoomSummary({ room }: { room: Room }) {
  return (
    <section aria-labelledby="room-name">
      <h1 id="room-name">{room.name}</h1>
      <p>Created on {new Date(room.createdAt).toLocaleDateString("en")}</p>
    </section>
  );
}
```

## features/rooms/index.ts

What the rest of the app may import.

```ts
export { getRoom } from "./api";
export { RoomSummary } from "./components/room-summary";
export type { Room } from "./types";
```

## app/rooms/[roomId]/page.tsx

Thin: fetch, handle not found, compose. In current Next.js, `params` is a promise.

```tsx
import { notFound } from "next/navigation";

import { ApiError } from "@/lib/api-client";
import { getRoom, RoomSummary } from "@/features/rooms";

export default async function RoomPage({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;

  try {
    const room = await getRoom(roomId);
    return <RoomSummary room={room} />;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      notFound();
    }
    throw error;
  }
}
```

## app/rooms/[roomId]/loading.tsx and error.tsx

Every route that loads data has a loading state and an error state.

```tsx
export default function Loading() {
  return <p role="status">Loading room...</p>;
}
```

```tsx
"use client";

export default function RoomError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert">
      <p>We could not load this room.</p>
      <button type="button" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
```

`error.tsx` is a client component because it has an event handler. It is the only reason for `"use client"` here, and it is as small as it can be. The error message is generic on purpose: do not show internal details to the user.

## features/rooms/components/room-summary.test.tsx

Test behavior through roles and visible text.

```tsx
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { RoomSummary } from "./room-summary";

afterEach(cleanup);

describe("RoomSummary", () => {
  it("shows the room name as the main heading", () => {
    render(<RoomSummary room={{ id: "r1", name: "Chess", createdAt: "2026-12-01T10:00:00Z" }} />);

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Chess");
  });
});
```

The page is async and thin, so it is not unit tested. Test the components and the hooks. A page is checked by running the app.

## What to copy from this example

- The route only fetches and composes. The work lives in `features/`.
- One API client in `lib/`, one `api.ts` per feature, and validation of what comes back.
- Presentational components that receive props, with `"use client"` only where it is needed.
- Loading, error and not-found states for every route that loads data.
- Generic user-facing error messages, with no internal details.
- Semantic HTML and tests through roles.
