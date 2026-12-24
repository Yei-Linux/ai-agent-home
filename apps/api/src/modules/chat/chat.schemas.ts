import { z } from "zod";

import { MAX_MESSAGE_LENGTH } from "./chat.constants";
import type { MessageDto, StoredMessage } from "./chat.types";

export const agentParamsSchema = z.object({ roomId: z.uuid(), agentId: z.uuid() });

const textPartSchema = z.object({
  type: z.literal("text"),
  text: z.string().trim().min(1).max(MAX_MESSAGE_LENGTH),
});

export const sendMessageBodySchema = z.object({
  message: z.object({
    role: z.literal("user"),
    parts: z.tuple([textPartSchema]),
  }),
});

export function toMessageDto(message: StoredMessage): MessageDto {
  return {
    id: message.id,
    role: message.role,
    parts: message.parts,
    createdAt: message.createdAt.toISOString(),
  };
}
