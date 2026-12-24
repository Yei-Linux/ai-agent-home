import { simulateReadableStream, type LanguageModel } from "ai";
import { MockLanguageModelV4 } from "ai/test";

import type { ModelRegistry } from "../../src/modules/chat/chat.models";

const FINISH_CHUNK = {
  type: "finish" as const,
  finishReason: { unified: "stop" as const, raw: "stop" },
  usage: {
    inputTokens: { total: 3, noCache: 3, cacheRead: 0, cacheWrite: 0 },
    outputTokens: { total: 5, text: 5, reasoning: 0 },
  },
};

function textChunks(parts: string[]) {
  return [
    { type: "text-start" as const, id: "text-1" },
    ...parts.map((delta) => ({ type: "text-delta" as const, id: "text-1", delta })),
    { type: "text-end" as const, id: "text-1" },
    FINISH_CHUNK,
  ];
}
export function textModel(parts: string[]): MockLanguageModelV4 {
  return new MockLanguageModelV4({
    doStream: async () => ({ stream: simulateReadableStream({ chunks: textChunks(parts) }) }),
  });
}
export function failingModel(error: Error): MockLanguageModelV4 {
  return new MockLanguageModelV4({
    doStream: async () => {
      throw error;
    },
  });
}
export function midStreamFailingModel(error: Error): MockLanguageModelV4 {
  return new MockLanguageModelV4({
    doStream: async () => ({
      stream: simulateReadableStream({
        chunks: [
          { type: "text-start" as const, id: "text-1" },
          { type: "text-delta" as const, id: "text-1", delta: "Some text, then " },
          { type: "error" as const, error },
        ],
      }),
    }),
  });
}
export function gatedModel(parts: string[]): { model: MockLanguageModelV4; open: () => void } {
  let open!: () => void;
  const gate = new Promise<void>((resolve) => (open = resolve));
  const model = new MockLanguageModelV4({
    doStream: async () => {
      const chunks = textChunks(parts);
      const stream = new ReadableStream({
        async start(controller) {
          controller.enqueue(chunks[0]);
          controller.enqueue(chunks[1]);
          await gate;
          for (const chunk of chunks.slice(2)) {
            controller.enqueue(chunk);
          }
          controller.close();
        },
      });
      return { stream };
    },
  });
  return { model, open };
}
export function registryOf(model: LanguageModel): ModelRegistry & { requested: unknown[] } {
  const requested: unknown[] = [];
  return {
    requested,
    getModel(spec) {
      requested.push(spec);
      return model;
    },
  };
}
