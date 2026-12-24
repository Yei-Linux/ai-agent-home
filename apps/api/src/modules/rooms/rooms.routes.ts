import type { FastifyInstance } from "fastify";

import { getCurrentUserId } from "../../shared/current-user";
import { toSinglePage } from "../../shared/pagination";
import { ROOMS_PATH } from "./rooms.constants";
import { toRoomDto } from "./rooms.schemas";
import type { RoomService } from "./rooms.service";

export interface RoomRoutesOptions {
  roomService: RoomService;
}

export async function roomRoutes(app: FastifyInstance, options: RoomRoutesOptions): Promise<void> {
  const { roomService } = options;

  app.get(ROOMS_PATH, async (request) => {
    const rooms = await roomService.listRooms(getCurrentUserId(request));
    return toSinglePage(rooms.map(toRoomDto));
  });
}
