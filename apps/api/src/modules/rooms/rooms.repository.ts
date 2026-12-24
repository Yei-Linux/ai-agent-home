import { and, asc, eq } from "drizzle-orm";

import type { Database } from "../../db/client";
import { rooms } from "../../db/schema";
import type { Room } from "./rooms.types";

export interface RoomRepository {
  listByOwner(ownerId: string): Promise<Room[]>;
  findOwned(ownerId: string, roomId: string): Promise<Room | null>;
}

const ROOM_COLUMNS = { id: rooms.id, ownerId: rooms.ownerId, name: rooms.name };

export class PostgresRoomRepository implements RoomRepository {
  constructor(private readonly db: Database) {}

  async listByOwner(ownerId: string): Promise<Room[]> {
    return this.db
      .select(ROOM_COLUMNS)
      .from(rooms)
      .where(eq(rooms.ownerId, ownerId))
      .orderBy(asc(rooms.createdAt), asc(rooms.id));
  }

  async findOwned(ownerId: string, roomId: string): Promise<Room | null> {
    const [room] = await this.db
      .select(ROOM_COLUMNS)
      .from(rooms)
      .where(and(eq(rooms.id, roomId), eq(rooms.ownerId, ownerId)))
      .limit(1);
    return room ?? null;
  }
}
