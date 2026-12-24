import { z } from "zod";

import type { Room, RoomDto } from "./rooms.types";

export const roomParamsSchema = z.object({ roomId: z.uuid() });

export function toRoomDto(room: Room): RoomDto {
  return { id: room.id, name: room.name };
}
