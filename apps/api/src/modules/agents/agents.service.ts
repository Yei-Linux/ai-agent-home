import { AgentNotFoundError } from "../../shared/errors";
import type { Room } from "../rooms";
import type { AgentRepository } from "./agents.repository";
import type { Agent, AgentSummary } from "./agents.types";

export interface RoomAccess {
  getOwnedRoom(userId: string, roomId: string): Promise<Room>;
}

export interface AgentServiceDependencies {
  repository: AgentRepository;
  rooms: RoomAccess;
}

export class AgentService {
  private readonly repository: AgentRepository;
  private readonly rooms: RoomAccess;

  constructor(dependencies: AgentServiceDependencies) {
    this.repository = dependencies.repository;
    this.rooms = dependencies.rooms;
  }

  async listAgents(userId: string, roomId: string): Promise<AgentSummary[]> {
    await this.rooms.getOwnedRoom(userId, roomId);
    return this.repository.listByRoom(roomId);
  }

  async getAgent(userId: string, roomId: string, agentId: string): Promise<Agent> {
    await this.rooms.getOwnedRoom(userId, roomId);
    const agent = await this.repository.findInRoom(roomId, agentId);
    if (!agent) {
      throw new AgentNotFoundError();
    }
    return agent;
  }
}
