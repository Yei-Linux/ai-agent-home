import { HEALTH_OK } from "./health.constants";

export const healthResponseSchema = {
  type: "object",
  properties: {
    status: { type: "string", const: HEALTH_OK },
  },
  required: ["status"],
  additionalProperties: false,
} as const;
