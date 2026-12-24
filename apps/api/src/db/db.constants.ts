import { fileURLToPath } from "node:url";

export const MAX_CONNECTIONS = 10;
export const CONNECTION_TIMEOUT_MS = 5_000;
export const IDLE_TIMEOUT_MS = 30_000;

export const POOL_ERROR_LOG = "database pool error";

export const MIGRATIONS_FOLDER = fileURLToPath(new URL("../../drizzle", import.meta.url));
export const YOUTUBE_ROOM_FOLDER = fileURLToPath(
  new URL("../../agents/youtube-room", import.meta.url),
);

export const MIGRATIONS_DONE_MESSAGE = "Migrations are up to date.";
export const MIGRATION_FAILED_PREFIX = "Migration failed";
export const SEED_FAILED_PREFIX = "Seed failed";
