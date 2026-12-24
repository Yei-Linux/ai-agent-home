import { API_ERROR_NOT_JSON, API_ERROR_UNEXPECTED_SHAPE } from "./api-constants";
import { ApiRequestError } from "./api-errors";
import type { Agent, Room, StoredMessage } from "./api-types";

type TextPart = StoredMessage["parts"][number];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseRoom(value: unknown): Room | undefined {
  if (!isRecord(value) || typeof value.id !== "string" || typeof value.name !== "string") {
    return undefined;
  }
  return { id: value.id, name: value.name };
}

export function parseAgent(value: unknown): Agent | undefined {
  const room = parseRoom(value);
  if (!room || !isRecord(value) || typeof value.role !== "string") {
    return undefined;
  }
  return { ...room, role: value.role };
}

function parseTextPart(value: unknown): TextPart | undefined {
  if (!isRecord(value) || value.type !== "text" || typeof value.text !== "string") {
    return undefined;
  }
  return { type: "text", text: value.text };
}

function parseTextParts(value: unknown): TextPart[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const parts = value.map(parseTextPart);
  return parts.every((part) => part !== undefined) ? parts : undefined;
}

export function parseMessage(value: unknown): StoredMessage | undefined {
  if (!isRecord(value) || typeof value.id !== "string") {
    return undefined;
  }
  const parts = parseTextParts(value.parts);
  if (!parts || (value.role !== "user" && value.role !== "assistant")) {
    return undefined;
  }
  return { id: value.id, role: value.role, parts };
}

export async function readItems(response: Response): Promise<unknown[]> {
  const body: unknown = await response.json().catch(() => {
    throw new ApiRequestError(API_ERROR_NOT_JSON);
  });
  if (!isRecord(body) || !Array.isArray(body.items)) {
    throw new ApiRequestError(API_ERROR_UNEXPECTED_SHAPE);
  }
  return body.items;
}
