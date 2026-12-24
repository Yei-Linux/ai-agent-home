import {
  AGENT_NOT_FOUND,
  CONVERSATION_BUSY,
  MISSING_ROW_MESSAGE,
  ROOM_NOT_FOUND,
} from "./errors.constants";

export type ErrorKind = "invalid" | "not_found" | "conflict";

export class AppError extends Error {
  constructor(
    readonly kind: ErrorKind,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class RoomNotFoundError extends AppError {
  constructor() {
    super("not_found", ROOM_NOT_FOUND.code, ROOM_NOT_FOUND.message);
  }
}

export class AgentNotFoundError extends AppError {
  constructor() {
    super("not_found", AGENT_NOT_FOUND.code, AGENT_NOT_FOUND.message);
  }
}

export class ConversationBusyError extends AppError {
  constructor() {
    super("conflict", CONVERSATION_BUSY.code, CONVERSATION_BUSY.message);
  }
}

export class MissingRowError extends Error {
  constructor() {
    super(MISSING_ROW_MESSAGE);
    this.name = "MissingRowError";
  }
}
