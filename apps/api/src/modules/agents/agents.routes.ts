import type { FastifyInstance } from "fastify";

import { getCurrentUserId } from "../../shared/current-user";
import { toSinglePage } from "../../shared/pagination";
import { roomParamsSchema } from "../rooms";
import { AGENTS_PATH } from "./agents.constants";
import { toAgentDto } from "./agents.schemas";
import type { AgentService } from "./agents.service";

export interface AgentRoutesOptions {
  agentService: AgentService;
}

export async function agentRoutes(
  app: FastifyInstance,
  options: AgentRoutesOptions,
): Promise<void> {
  const { agentService } = options;

  app.get(AGENTS_PATH, async (request) => {
    const { roomId } = roomParamsSchema.parse(request.params);
    const agents = await agentService.listAgents(getCurrentUserId(request), roomId);
    return toSinglePage(agents.map(toAgentDto));
  });
}
