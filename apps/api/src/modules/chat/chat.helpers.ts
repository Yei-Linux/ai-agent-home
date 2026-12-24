import type { messages } from "../../db/schema";
import type { ChatLogger, MessageRole, NewMessage, StoredMessage } from "./chat.types";

interface FinishedAnswer {
  text: string;
  finishReason: string;
}

interface ConsumableResult {
  consumeStream(): PromiseLike<void>;
}

type LogFields = Parameters<ChatLogger["error"]>[0];

export function toLogFields(error: unknown): LogFields {
  const errorName = error instanceof Error ? error.name : "unknown";
  const statusCode = (error as { statusCode?: unknown } | null)?.statusCode;
  return typeof statusCode === "number" ? { errorName, statusCode } : { errorName };
}

export function textMessage(id: string, role: MessageRole, text: string): NewMessage {
  return { id, role, parts: [{ type: "text", text }] };
}

export function toModelInput(history: StoredMessage[]) {
  return history.map(({ role, parts }) => ({ role, parts }));
}

export function isSavableAnswer({ text, finishReason }: FinishedAnswer): boolean {
  return finishReason !== "error" && text !== "";
}

export function onceOnly(action: () => void): () => void {
  let done = false;
  return () => {
    if (done) {
      return;
    }
    done = true;
    action();
  };
}

export function finishEvenIfClientLeaves(result: ConsumableResult): void {
  void result.consumeStream();
}

export function toStoredMessage(row: typeof messages.$inferSelect): StoredMessage {
  return {
    id: row.id,
    role: row.role,
    parts: row.parts,
    createdAt: row.createdAt,
  };
}

export function unknownProviderMessage(provider: string): string {
  return `Unknown model provider "${provider}"`;
}
