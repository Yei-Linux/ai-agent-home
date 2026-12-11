# Example module: rooms

Read this before writing a new module. It shows the shape, not the final code: adapt it to the stack and the decisions in the change's `design.md`. The validation library and the data access library are not decided yet, so the example uses Fastify's built-in JSON Schema and a repository interface.

A module is complete when each piece below exists and does only its job. A small module can merge the controller into the routes file, as this example does.

## Files

```
modules/rooms/
├── index.ts
├── rooms.types.ts
├── rooms.schemas.ts
├── rooms.repository.ts
├── rooms.service.ts
├── rooms.routes.ts
├── rooms.service.test.ts
└── rooms.routes.test.ts
shared/errors.ts
plugins/error-handler.ts
```

## shared/errors.ts

Errors say what went wrong in domain terms. They know nothing about HTTP.

```ts
export type ErrorKind = "invalid" | "unauthenticated" | "forbidden" | "not_found" | "conflict";

export class AppError extends Error {
  constructor(
    readonly kind: ErrorKind,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "AppError";
  }
}
```

## plugins/error-handler.ts

The only place that turns errors into HTTP responses.

```ts
import type { FastifyInstance } from "fastify";

import { AppError, type ErrorKind } from "../shared/errors";

const statusByKind: Record<ErrorKind, number> = {
  invalid: 400,
  unauthenticated: 401,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
};

export function registerErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler((error, request, reply) => {
    if (error instanceof AppError) {
      return reply
        .status(statusByKind[error.kind])
        .send({ error: { code: error.code, message: error.message } });
    }

    if ("validation" in error && error.validation) {
      return reply
        .status(400)
        .send({ error: { code: "VALIDATION_FAILED", message: error.message } });
    }

    request.log.error(error);
    return reply
      .status(500)
      .send({ error: { code: "INTERNAL_ERROR", message: "Something went wrong" } });
  });
}
```

## rooms.types.ts

```ts
export interface Room {
  id: string;
  ownerId: string;
  name: string;
  createdAt: Date;
}

export interface RoomDto {
  id: string;
  name: string;
  createdAt: string;
}
```

## rooms.schemas.ts

```ts
const roomDtoSchema = {
  type: "object",
  properties: {
    id: { type: "string", format: "uuid" },
    name: { type: "string" },
    createdAt: { type: "string", format: "date-time" },
  },
  required: ["id", "name", "createdAt"],
  additionalProperties: false,
} as const;

export const getRoomSchema = {
  params: {
    type: "object",
    properties: { roomId: { type: "string", format: "uuid" } },
    required: ["roomId"],
  },
  response: { 200: roomDtoSchema },
} as const;
```

## rooms.repository.ts

An interface that the service depends on, and an implementation that is the only code touching the database.

```ts
import type { Room } from "./rooms.types";

export interface RoomRepository {
  findById(id: string): Promise<Room | null>;
}

// createRoomRepository(db) implements RoomRepository with the chosen data access library.
```

## rooms.service.ts

Business rules. It receives its dependencies and knows nothing about Fastify or HTTP.

```ts
import { AppError } from "../../shared/errors";
import type { RoomRepository } from "./rooms.repository";
import type { Room } from "./rooms.types";

export interface RoomService {
  getRoom(userId: string, roomId: string): Promise<Room>;
}

export function createRoomService({ repository }: { repository: RoomRepository }): RoomService {
  return {
    async getRoom(userId, roomId) {
      const room = await repository.findById(roomId);

      // Rooms are isolated. Someone else's room is reported as missing, so its existence is not revealed.
      if (!room || room.ownerId !== userId) {
        throw new AppError("not_found", "ROOM_NOT_FOUND", "Room not found");
      }

      return room;
    },
  };
}
```

When a rule grows, move it to a named policy function such as `canAccessRoom(userId, room)`, and test it on its own.

## rooms.routes.ts

Wires the route to the service and maps the entity to a response shape. No business rules here.

```ts
import type { FastifyInstance } from "fastify";

import { getAuthenticatedUserId } from "../../plugins/auth"; // provided by the authentication change
import { getRoomSchema } from "./rooms.schemas";
import type { RoomService } from "./rooms.service";
import type { Room, RoomDto } from "./rooms.types";

function toRoomDto(room: Room): RoomDto {
  return { id: room.id, name: room.name, createdAt: room.createdAt.toISOString() };
}

export async function roomRoutes(
  app: FastifyInstance,
  options: { service: RoomService },
): Promise<void> {
  app.get<{ Params: { roomId: string } }>(
    "/rooms/:roomId",
    { schema: getRoomSchema },
    async (request) => {
      // The authentication plugin identifies the user. Never trust a user id sent by the client.
      const userId = getAuthenticatedUserId(request);
      const room = await options.service.getRoom(userId, request.params.roomId);
      return toRoomDto(room);
    },
  );
}
```

## index.ts

The public face of the module. Other modules import only from here.

```ts
export { roomRoutes } from "./rooms.routes";
export { createRoomService, type RoomService } from "./rooms.service";
export type { Room } from "./rooms.types";
```

## Wiring in app.ts

Dependencies are created in one place and passed in.

```ts
const roomService = createRoomService({ repository: createRoomRepository(db) });
app.register(roomRoutes, { prefix: "/api", service: roomService });
```

## Tests

Test the service with a fake repository, and the routes with `inject()`.

```ts
function fakeRepository(rooms: Room[]): RoomRepository {
  return { findById: async (id) => rooms.find((room) => room.id === id) ?? null };
}

it("reports someone else's room as not found", async () => {
  const room = { id: "r1", ownerId: "alice", name: "Chess", createdAt: new Date() };
  const service = createRoomService({ repository: fakeRepository([room]) });

  await expect(service.getRoom("bob", "r1")).rejects.toMatchObject({ code: "ROOM_NOT_FOUND" });
});
```

## What to copy from this example

- Domain errors in the service, one handler that maps them to HTTP.
- Authorization in the service, with ownership checked on every access.
- Response schemas that list only what may leave the API, plus a mapping function to a response shape.
- Dependencies passed in, so tests use fakes.
- Each file doing one job.
