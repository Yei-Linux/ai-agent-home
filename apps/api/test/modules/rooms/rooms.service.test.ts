import { describe, expect, it } from "vitest";

import { RoomNotFoundError } from "../../../src/shared/errors";
import type { RoomRepository } from "../../../src/modules/rooms/rooms.repository";
import { RoomService } from "../../../src/modules/rooms/rooms.service";
import type { Room } from "../../../src/modules/rooms/rooms.types";

const USER = "00000000-0000-4000-8000-000000000001";
const OTHER_USER = "00000000-0000-4000-8000-000000000002";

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

const ownRoom: Room = { id: "11111111-1111-4111-8111-111111111111", ownerId: USER, name: "Mine" };
const foreignRoom: Room = {
  id: "22222222-2222-4222-8222-222222222222",
  ownerId: OTHER_USER,
  name: "Theirs",
};

describe("room service", () => {
  const service = new RoomService({ repository: fakeRepository([ownRoom, foreignRoom]) });

  it("lists only the Rooms of the user", async () => {
    expect(await service.listRooms(USER)).toEqual([ownRoom]);
  });

  it("returns an owned Room", async () => {
    expect(await service.getOwnedRoom(USER, ownRoom.id)).toEqual(ownRoom);
  });

  it("raises the same error for a Room of another owner and for a Room that does not exist", async () => {
    const foreign = await service.getOwnedRoom(USER, foreignRoom.id).catch((error) => error);
    const missing = await service
      .getOwnedRoom(USER, "33333333-3333-4333-8333-333333333333")
      .catch((error) => error);

    expect(foreign).toBeInstanceOf(RoomNotFoundError);
    expect(missing).toBeInstanceOf(RoomNotFoundError);
    expect(foreign.code).toBe(missing.code);
    expect(foreign.message).toBe(missing.message);
  });
});
