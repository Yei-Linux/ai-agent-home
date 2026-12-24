import type { ChatTransport, UIMessage, UIMessageChunk } from "ai";

import { ABORT_ERROR_TEXT, AGENT_STATUS } from "./constants";
import type { AgentStatus } from "./types";

export function messageText(message: UIMessage): string {
  return message.parts.map((part) => (part.type === "text" ? part.text : "")).join("");
}

export function authorName(message: UIMessage, agentName: string): string {
  return message.role === "user" ? "You" : agentName;
}

export function statusFromChat(chatStatus: string): AgentStatus {
  const responding = chatStatus === "submitted" || chatStatus === "streaming";
  return responding ? AGENT_STATUS.responding : AGENT_STATUS.ready;
}

function abortToError(chunk: UIMessageChunk): UIMessageChunk {
  return chunk.type === "abort" ? { type: "error", errorText: ABORT_ERROR_TEXT } : chunk;
}

function abortToErrorStream(): TransformStream<UIMessageChunk, UIMessageChunk> {
  return new TransformStream({
    transform: (chunk, controller) => controller.enqueue(abortToError(chunk)),
  });
}

export function failOnAbort(transport: ChatTransport<UIMessage>): ChatTransport<UIMessage> {
  return {
    ...transport,
    sendMessages: async (options) =>
      (await transport.sendMessages(options)).pipeThrough(abortToErrorStream()),
    reconnectToStream: (options) => transport.reconnectToStream(options),
  };
}
