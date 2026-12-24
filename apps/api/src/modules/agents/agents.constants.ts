export const AGENTS_PATH = "/rooms/:roomId/agents";

export const MODEL_PROVIDERS = ["anthropic"] as const;

export const ROOM_FILE = "room.json";
export const JSON_EXTENSION = ".json";
export const INSTRUCTIONS_EXTENSION = ".md";
export const FILE_ENCODING = "utf8";

export const KEY_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const KEY_PATTERN_MESSAGE = "must be lowercase words joined by -";
export const FILE_LEVEL_PATH = "(file)";
export const ISSUE_SEPARATOR = "; ";
export const UNREADABLE_FOLDER_MESSAGE = "the definitions folder cannot be read";
