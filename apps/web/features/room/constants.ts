export const AGENT_STATUS = {
  ready: "Ready",
  responding: "Responding",
} as const;

export const FAILURE_MESSAGE = "The agent could not answer. Please try again.";
export const NO_MESSAGES_TEXT = "No messages yet.";
export const NO_AGENTS_TEXT = "This Room has no agents yet.";
export const AGENTS_HEADING = "Agents";
export const NOTICE_HEADING = "Room";
export const NO_ROOM_TEXT = "No Room found. Run";
export const NO_ROOM_COMMAND = "pnpm db:seed";
export const NO_ROOM_TEXT_END = "to create one.";
export const ROOM_UNAVAILABLE_TEXT =
  "The Room could not be loaded. Check that the API is running and try again.";

export const MAX_MESSAGE_LENGTH = 10_000;
export const ABORT_ERROR_TEXT = "ABORTED";
export const AGENTS_HEADING_ID = "agents-heading";
