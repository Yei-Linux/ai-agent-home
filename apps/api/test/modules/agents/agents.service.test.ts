import { describe, expect, it, vi } from "vitest";

import { AgentNotFoundError, RoomNotFoundError } from "../../../src/shared/errors";
import type { AgentRepository } from "../../../src/modules/agents/agents.repository";
import { AgentService, type RoomAccess } from "../../../src/modules/agents/agents.service";
import type { Agent, AgentSummary } from "../../../src/modules/agents/agents.types";

const USER = "00000000-0000-4000-8000-000000000001";
const OWN_ROOM = "11111111-1111-4111-8111-111111111111";
const FOREIGN_ROOM = "22222222-2222-4222-8222-222222222222";

const agents: AgentSummary[] = [
  { id: "a1", name: "Researcher", role: "Topic researcher" },
  { id: "a2", name: "Writer", role: "Scriptwriter" },
];

const fullAgent: Agent = {
  ...agents[0]!,
  instructions: "Do research.",
  model: { provider: "anthropic", name: "model" },
};

function setup() {
  const listByRoom = vi.fn<AgentRepository["listByRoom"]>(async () => agents);
  const rooms: RoomAccess = {
    async getOwnedRoom(userId, roomId) {
      if (userId !== USER || roomId !== OWN_ROOM) {
        throw new RoomNotFoundError();
      }
      return { id: roomId, ownerId: userId, name: "Room" };
    },
  };
  const findInRoom = vi.fn<AgentRepository["findInRoom"]>(async (roomId, agentId) =>
    roomId === OWN_ROOM && agentId === "a1" ? fullAgent : null,
  );
  return {
    listByRoom,
    findInRoom,
    service: new AgentService({ repository: { listByRoom, findInRoom }, rooms }),
  };
}

describe("agent service", () => {
  it("lists the agents of an owned Room", async () => {
    const { service } = setup();

    expect(await service.listAgents(USER, OWN_ROOM)).toEqual(agents);
  });

  it("raises ROOM_NOT_FOUND and reads no agents for a Room of another owner", async () => {
    const { service, listByRoom } = setup();

    await expect(service.listAgents(USER, FOREIGN_ROOM)).rejects.toBeInstanceOf(RoomNotFoundError);
    expect(listByRoom).not.toHaveBeenCalled();
  });

  it("returns one agent of an owned Room", async () => {
    const { service } = setup();

    expect(await service.getAgent(USER, OWN_ROOM, "a1")).toEqual(fullAgent);
  });

  it("raises AGENT_NOT_FOUND for an agent that is not in the Room", async () => {
    const { service } = setup();

    await expect(service.getAgent(USER, OWN_ROOM, "other")).rejects.toBeInstanceOf(
      AgentNotFoundError,
    );
  });

  it("checks the Room before looking for the agent", async () => {
    const { service, findInRoom } = setup();

    await expect(service.getAgent(USER, FOREIGN_ROOM, "a1")).rejects.toBeInstanceOf(
      RoomNotFoundError,
    );
    expect(findInRoom).not.toHaveBeenCalled();
  });
});
