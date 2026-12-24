import type { UIMessageChunk } from "ai";

export type MessageRole = "user" | "assistant";

export interface TextPart {
  type: "text";
  text: string;
}

export interface StoredMessage {
  id: string;
  role: MessageRole;
  parts: TextPart[];
  createdAt: Date;
}

export interface NewMessage {
  id: string;
  role: MessageRole;
  parts: TextPart[];
}

export interface MessageDto {
  id: string;
  role: MessageRole;
  parts: TextPart[];
  createdAt: string;
}

export type AnswerStream = ReadableStream<UIMessageChunk>;

export interface ChatLogger {
  error(fields: { errorName: string; statusCode?: number }, message: string): void;
}
