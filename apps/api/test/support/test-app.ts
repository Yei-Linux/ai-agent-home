import type { FastifyInstance } from "fastify";

import { buildServer, type BuildServerOptions } from "../../src/app";
import type { Database } from "../../src/db/client";
import { AgentService, PostgresAgentRepository } from "../../src/modules/agents";
import {
  ChatService,
  InMemoryConversationGuard,
  PostgresConversationRepository,
  type ModelRegistry,
} from "../../src/modules/chat";
import { PostgresRoomRepository, RoomService } from "../../src/modules/rooms";

export function buildTestApp(
  db: Database,
  models: ModelRegistry,
  options: Pick<BuildServerOptions, "logger"> = {},
): FastifyInstance {
  const roomService = new RoomService({ repository: new PostgresRoomRepository(db) });
  const agentService = new AgentService({
    repository: new PostgresAgentRepository(db),
    rooms: roomService,
  });
  const chatService = new ChatService({
    agents: agentService,
    conversations: new PostgresConversationRepository(db),
    models,
    guard: new InMemoryConversationGuard(),
  });

  return buildServer({ ...options, services: { roomService, agentService, chatService } });
}

export class UnusedModelRegistry implements ModelRegistry {
  getModel(): never {
    throw new Error("This test must not call a model");
  }
}
