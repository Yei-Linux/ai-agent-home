import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { Pool } from "pg";

import { errorNameOf } from "../shared/errors.helpers";
import type { Secret } from "../shared/secret";
import {
  CONNECTION_TIMEOUT_MS,
  IDLE_TIMEOUT_MS,
  MAX_CONNECTIONS,
  POOL_ERROR_LOG,
} from "./db.constants";
import * as schema from "./schema";

export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

export interface DatabaseConnection {
  db: NodePgDatabase<typeof schema>;
  close(): Promise<void>;
}

export interface PoolLogger {
  error(fields: { errorName: string }, message: string): void;
}

const consoleLogger: PoolLogger = {
  error: ({ errorName }, message) => console.error(`${message}: ${errorName}`),
};

export function logPoolErrors(pool: Pool, log: PoolLogger): void {
  pool.on("error", (error) => log.error({ errorName: errorNameOf(error) }, POOL_ERROR_LOG));
}

export function createDatabase(
  databaseUrl: Secret,
  log: PoolLogger = consoleLogger,
): DatabaseConnection {
  const pool = new Pool({
    connectionString: databaseUrl.reveal(),
    max: MAX_CONNECTIONS,
    connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
    idleTimeoutMillis: IDLE_TIMEOUT_MS,
  });
  logPoolErrors(pool, log);

  return { db: drizzle(pool, { schema }), close: () => pool.end() };
}
