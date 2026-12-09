import type { FastifyInstance } from "fastify";

const healthResponseSchema = {
  type: "object",
  properties: {
    status: { type: "string", const: "ok" },
  },
  required: ["status"],
  additionalProperties: false,
} as const;

export async function healthRoutes(app: FastifyInstance): Promise<void> {
  app.get("/health", { schema: { response: { 200: healthResponseSchema } } }, async () => ({
    status: "ok" as const,
  }));
}
