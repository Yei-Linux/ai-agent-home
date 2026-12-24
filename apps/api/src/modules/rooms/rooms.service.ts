import { RoomNotFoundError } from "../../shared/errors";
import type { RoomRepository } from "./rooms.repository";
import type { Room } from "./rooms.types";

export interface RoomServiceDependencies {
  repository: RoomRepository;
}

export class RoomService {
  private readonly repository: RoomRepository;

  constructor(dependencies: RoomServiceDependencies) {
    this.repository = dependencies.repository;
  }

  listRooms(userId: string): Promise<Room[]> {
    return this.repository.listByOwner(userId);
  }

  async getOwnedRoom(userId: string, roomId: string): Promise<Room> {
    const room = await this.repository.findOwned(userId, roomId);
    if (!room) {
      throw new RoomNotFoundError();
    }
    return room;
  }
}
