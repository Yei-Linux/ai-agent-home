import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";

import { errorNameOf } from "../shared/errors.helpers";
import { createDatabase } from "./client";
import {
  MIGRATION_FAILED_PREFIX,
  MIGRATIONS_DONE_MESSAGE,
  MIGRATIONS_FOLDER,
} from "./db.constants";
import type * as schema from "./schema";
import { isEntryPoint, readDatabaseUrlForScript } from "./script-setup";

export async function migrateDatabase(db: NodePgDatabase<typeof schema>): Promise<void> {
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
}

async function main(): Promise<void> {
  const connection = createDatabase(readDatabaseUrlForScript());
  try {
    await migrateDatabase(connection.db);
    console.log(MIGRATIONS_DONE_MESSAGE);
  } catch (error) {
    console.error(`${MIGRATION_FAILED_PREFIX}: ${errorNameOf(error)}`);
    process.exitCode = 1;
  } finally {
    await connection.close();
  }
}

if (isEntryPoint(import.meta.url)) {
  void main();
}
