import type { ChatTransport, UIMessage, UIMessageChunk } from "ai";

export type ControlledTransport = {
  transport: ChatTransport<UIMessage>;
  sent: UIMessage[][];
  push: (...chunks: UIMessageChunk[]) => void;
  close: () => void;
};
export function createControlledTransport(): ControlledTransport {
  const sent: UIMessage[][] = [];
  let controller: ReadableStreamDefaultController<UIMessageChunk> | undefined;

  return {
    sent,
    transport: {
      sendMessages: async ({ messages }) => {
        sent.push(messages);
        return new ReadableStream<UIMessageChunk>({
          start(streamController) {
            controller = streamController;
          },
        });
      },
      reconnectToStream: async () => null,
    },
    push: (...chunks) => chunks.forEach((chunk) => controller?.enqueue(chunk)),
    close: () => controller?.close(),
  };
}

export function textAnswer(id: string, ...deltas: string[]): UIMessageChunk[] {
  return [
    { type: "start" },
    { type: "text-start", id },
    ...deltas.map((delta) => ({ type: "text-delta" as const, id, delta })),
  ];
}

export const finishAnswer = (id: string): UIMessageChunk[] => [
  { type: "text-end", id },
  { type: "finish" },
];
