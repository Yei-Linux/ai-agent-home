export const ROOM_NOT_FOUND = { code: "ROOM_NOT_FOUND", message: "Room not found" } as const;

export const AGENT_NOT_FOUND = { code: "AGENT_NOT_FOUND", message: "Agent not found" } as const;

export const CONVERSATION_BUSY = {
  code: "CONVERSATION_BUSY",
  message: "An answer is already being generated for this conversation",
} as const;

export const MISSING_ROW_MESSAGE = "The database returned no row";

export const UNKNOWN_ERROR_NAME = "unknown";
