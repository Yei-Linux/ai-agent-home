import Fastify, { type FastifyInstance, type FastifyServerOptions } from "fastify";

import { API_PREFIX } from "./app.constants";
import { registerErrorHandler } from "./plugins/error-handler";
import { healthRoutes } from "./routes/health";
import { agentRoutes, type AgentService } from "./modules/agents";
import { chatRoutes, type ChatService } from "./modules/chat";
import { roomRoutes, type RoomService } from "./modules/rooms";

export interface AppServices {
  roomService: RoomService;
  agentService: AgentService;
  chatService: ChatService;
}

export interface BuildServerOptions {
  logger?: FastifyServerOptions["logger"];
  services?: AppServices;
}

export function buildServer(options: BuildServerOptions = {}): FastifyInstance {
  const app = Fastify({ logger: options.logger ?? false });

  registerErrorHandler(app);
  app.register(healthRoutes, { prefix: API_PREFIX });

  if (options.services) {
    const { roomService, agentService, chatService } = options.services;
    app.register(roomRoutes, { prefix: API_PREFIX, roomService });
    app.register(agentRoutes, { prefix: API_PREFIX, agentService });
    app.register(chatRoutes, { prefix: API_PREFIX, chatService });
  }

  return app;
}
