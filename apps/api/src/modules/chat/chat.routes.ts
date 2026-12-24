import { Readable } from "node:stream";
import type { ReadableStream as NodeWebStream } from "node:stream/web";

import { createUIMessageStreamResponse } from "ai";
import type { FastifyInstance, FastifyReply } from "fastify";

import { getCurrentUserId } from "../../shared/current-user";
import { toSinglePage } from "../../shared/pagination";
import { MESSAGES_PATH, NO_TRANSFORM_CACHE_CONTROL } from "./chat.constants";
import { agentParamsSchema, sendMessageBodySchema, toMessageDto } from "./chat.schemas";
import type { ChatService } from "./chat.service";
import type { AnswerStream } from "./chat.types";

export interface ChatRoutesOptions {
  chatService: ChatService;
}

function replyWithStream(reply: FastifyReply, stream: AnswerStream): FastifyReply {
  const response = createUIMessageStreamResponse({ stream });
  reply.status(response.status);
  response.headers.forEach((value, name) => reply.header(name, value));
  reply.header("cache-control", NO_TRANSFORM_CACHE_CONTROL);
  return reply.send(Readable.fromWeb(response.body as NodeWebStream));
}

export async function chatRoutes(app: FastifyInstance, options: ChatRoutesOptions): Promise<void> {
  const { chatService } = options;

  app.get(MESSAGES_PATH, async (request) => {
    const { roomId, agentId } = agentParamsSchema.parse(request.params);
    const messages = await chatService.listMessages(getCurrentUserId(request), roomId, agentId);
    return toSinglePage(messages.map(toMessageDto));
  });

  app.post(MESSAGES_PATH, async (request, reply) => {
    const { roomId, agentId } = agentParamsSchema.parse(request.params);
    const { message } = sendMessageBodySchema.parse(request.body);
    const [{ text }] = message.parts;
    const userId = getCurrentUserId(request);

    const stream = await chatService.sendMessage(userId, roomId, agentId, text, {
      log: request.log,
    });
    return replyWithStream(reply, stream);
  });
}
