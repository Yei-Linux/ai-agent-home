import type { FastifyInstance } from "fastify";

import { HEALTH_OK, HEALTH_PATH } from "./health.constants";
import { healthResponseSchema } from "./health.schemas";

export async function healthRoutes(app: FastifyInstance): Promise<void> {
  app.get(HEALTH_PATH, { schema: { response: { 200: healthResponseSchema } } }, async () => ({
    status: HEALTH_OK,
  }));
}
