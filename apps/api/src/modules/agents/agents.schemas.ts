import { z } from "zod";

import { KEY_PATTERN, KEY_PATTERN_MESSAGE, MODEL_PROVIDERS } from "./agents.constants";
import type { AgentDto, AgentSummary } from "./agents.types";

const keySchema = z.string().regex(KEY_PATTERN, KEY_PATTERN_MESSAGE);
const textSchema = z.string().trim().min(1);

export const roomFileSchema = z.strictObject({ key: keySchema, name: textSchema });

export const agentFileSchema = z.strictObject({
  key: keySchema,
  position: z.number().int().min(1),
  name: textSchema,
  role: textSchema,
  model: z.strictObject({ provider: z.enum(MODEL_PROVIDERS), name: textSchema }),
});

export function toAgentDto(agent: AgentSummary): AgentDto {
  return { id: agent.id, name: agent.name, role: agent.role };
}
