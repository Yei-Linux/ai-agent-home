# Example module: rooms

Read this before writing a new module. It shows the **structure**: which files a module has and what each one holds. The code is the real `rooms` module of `apps/api`. For the **style** of the code (no comments, short methods, classes, constants and helpers in files), read `good-code-example.md` in this folder. Adapt both to the change's `design.md`.

A module is complete when each piece below exists and does only its job. A small module can merge the controller into the routes file, as this one does.

## Files

```
apps/api/
├── src/
│   ├── modules/rooms/
│   │   ├── index.ts
│   │   ├── rooms.types.ts
│   │   ├── rooms.constants.ts
│   │   ├── rooms.schemas.ts
│   │   ├── rooms.repository.ts
│   │   ├── rooms.service.ts
│   │   └── rooms.routes.ts
│   ├── shared/
│   │   ├── errors.ts
│   │   └── errors.constants.ts
│   └── plugins/
│       └── error-handler.ts
└── test/
    ├── modules/rooms/
    │   ├── rooms.service.test.ts
    │   ├── rooms.repository.test.ts
    │   └── rooms.routes.test.ts
    └── support/
        └── test-app.ts
```

The tests are not in `src/`. They mirror it under `test/`, and the fakes and builders they share are in `test/support/`.

## shared/errors.ts

Errors say what went wrong in domain terms. They know nothing about HTTP. The codes and messages are constants in `errors.constants.ts`.

```ts
export type ErrorKind = "invalid" | "not_found" | "conflict";

export class AppError extends Error {
  constructor(
    readonly kind: ErrorKind,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class RoomNotFoundError extends AppError {
  constructor() {
    super("not_found", ROOM_NOT_FOUND.code, ROOM_NOT_FOUND.message);
  }
}
```

```ts
export const ROOM_NOT_FOUND = { code: "ROOM_NOT_FOUND", message: "Room not found" } as const;
```

## plugins/error-handler.ts

The only place that turns errors into HTTP responses. It is a handful of small functions, so each case is one short branch.

```ts
function sendError(reply: FastifyReply, status: number, code: string, message: string) {
  return reply.status(status).send({ error: { code, message } });
}

function handleError(error: unknown, request: FastifyRequest, reply: FastifyReply) {
  if (error instanceof AppError) {
    return sendError(reply, STATUS_BY_KIND[error.kind], error.code, error.message);
  }
  if (error instanceof ZodError) {
    return sendInvalid(reply, BAD_REQUEST_STATUS);
  }
  const clientStatus = clientErrorStatus(error);
  if (clientStatus !== undefined) {
    return sendInvalid(reply, clientStatus);
  }
  return sendUnexpected(request, reply, error);
}

export function registerErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler(handleError);
}
```

## rooms.types.ts

```ts
export interface Room {
  id: string;
  ownerId: string;
  name: string;
}

export interface RoomDto {
  id: string;
  name: string;
}
```

## rooms.constants.ts

```ts
export const ROOMS_PATH = "/rooms";
```

## rooms.schemas.ts

Validation of what comes in, and the mapping to what goes out. A response shape lists only what may leave the API.

```ts
export const roomParamsSchema = z.object({ roomId: z.uuid() });

export function toRoomDto(room: Room): RoomDto {
  return { id: room.id, name: room.name };
}
```

## rooms.repository.ts

An interface that the service depends on, and a class that is the only code touching the database. The query asks for the owner too, so a Room of another owner is never returned.

```ts
export interface RoomRepository {
  listByOwner(ownerId: string): Promise<Room[]>;
  findOwned(ownerId: string, roomId: string): Promise<Room | null>;
}

export class PostgresRoomRepository implements RoomRepository {
  constructor(private readonly db: Database) {}

  async findOwned(ownerId: string, roomId: string): Promise<Room | null> {
    const [room] = await this.db
      .select(ROOM_COLUMNS)
      .from(rooms)
      .where(and(eq(rooms.id, roomId), eq(rooms.ownerId, ownerId)))
      .limit(1);
    return room ?? null;
  }
}
```

## rooms.service.ts

Business rules. A class that receives its dependencies in the constructor. It knows nothing about Fastify or HTTP. A Room of another owner and a Room that does not exist raise the same error, so a caller cannot tell them apart.

```ts
export class RoomService {
  private readonly repository: RoomRepository;

  constructor(dependencies: RoomServiceDependencies) {
    this.repository = dependencies.repository;
  }

  async getOwnedRoom(userId: string, roomId: string): Promise<Room> {
    const room = await this.repository.findOwned(userId, roomId);
    if (!room) {
      throw new RoomNotFoundError();
    }
    return room;
  }
}
```

When a rule grows, move it to a named policy function such as `canAccessRoom(userId, room)`, and test it on its own.

## rooms.routes.ts

Wires the route to the service. No business rules here. The user is never read from the request: `getCurrentUserId` is the one place that knows who is calling.

```ts
export async function roomRoutes(app: FastifyInstance, options: RoomRoutesOptions): Promise<void> {
  const { roomService } = options;

  app.get(ROOMS_PATH, async (request) => {
    const rooms = await roomService.listRooms(getCurrentUserId(request));
    return toSinglePage(rooms.map(toRoomDto));
  });
}
```

## index.ts

The public face of the module. Other modules import only from here.

```ts
export { PostgresRoomRepository, type RoomRepository } from "./rooms.repository";
export { roomRoutes } from "./rooms.routes";
export { roomParamsSchema } from "./rooms.schemas";
export { RoomService } from "./rooms.service";
export type { Room, RoomDto } from "./rooms.types";
```

## Wiring in server.ts

The objects are created in one place, in plain code, and passed in.

```ts
const roomService = new RoomService({ repository: new PostgresRoomRepository(connection.db) });
```

## Tests

The service is tested with a fake repository, and the routes with `app.inject()`. The test lives in `test/modules/rooms/` and imports from `src/` with relative paths.

```ts
function fakeRepository(stored: Room[]): RoomRepository {
  return {
    async listByOwner(ownerId) {
      return stored.filter((room) => room.ownerId === ownerId);
    },
    async findOwned(ownerId, roomId) {
      return stored.find((room) => room.id === roomId && room.ownerId === ownerId) ?? null;
    },
  };
}

it("raises the same error for a Room of another owner and for a Room that does not exist", async () => {
  const foreign = await service.getOwnedRoom(USER, foreignRoom.id).catch((error) => error);
  const missing = await service.getOwnedRoom(USER, MISSING_ROOM_ID).catch((error) => error);

  expect(foreign).toBeInstanceOf(RoomNotFoundError);
  expect(missing).toBeInstanceOf(RoomNotFoundError);
  expect(foreign.message).toBe(missing.message);
});
```

## What to copy from this example

- Domain errors in the service, one handler that maps them to HTTP.
- Authorization in the service and in the query, with ownership checked on every access.
- Response shapes that list only what may leave the API, with a mapping function.
- A class with its dependencies passed to the constructor, so tests use fakes.
- Fixed values in a `constants` file, and each file doing one job.
- Tests in `test/`, mirroring `src/`.
