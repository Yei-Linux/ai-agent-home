import Fastify, { type FastifyInstance } from "fastify";

import { healthRoutes } from "./routes/health";

const API_PREFIX = "/api";

export interface BuildServerOptions {
  logger?: boolean;
}

export function buildServer(options: BuildServerOptions = {}): FastifyInstance {
  const app = Fastify({ logger: options.logger ?? false });

  app.register(healthRoutes, { prefix: API_PREFIX });

  return app;
}
