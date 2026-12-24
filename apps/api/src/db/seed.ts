import { sql } from "drizzle-orm";

import { DefinitionError, loadRoomDefinition, type RoomDefinition } from "../modules/agents";
import { LOCAL_USER_ID } from "../shared/current-user.constants";
import { errorNameOf } from "../shared/errors.helpers";
import { createDatabase, type Database, type Transaction } from "./client";
import { SEED_FAILED_PREFIX, YOUTUBE_ROOM_FOLDER } from "./db.constants";
import { agents, rooms } from "./schema";
import { seededMessage, toAgentValues } from "./seed.helpers";
import { isEntryPoint, readDatabaseUrlForScript } from "./script-setup";
import { requireRow } from "../shared/require-row";

async function upsertRoom(tx: Transaction, ownerId: string, definition: RoomDefinition) {
  const rows = await tx
    .insert(rooms)
    .values({ ownerId, key: definition.key, name: definition.name })
    .onConflictDoUpdate({ target: [rooms.ownerId, rooms.key], set: { name: definition.name } })
    .returning({ id: rooms.id });
  return requireRow(rows);
}

async function upsertAgent(
  tx: Transaction,
  roomId: string,
  agent: RoomDefinition["agents"][number],
) {
  const values = toAgentValues(agent);
  await tx
    .insert(agents)
    .values({ roomId, key: agent.key, ...values })
    .onConflictDoUpdate({
      target: [agents.roomId, agents.key],
      set: { ...values, updatedAt: sql`now()` },
    });
}

export async function seedRoom(
  db: Database,
  ownerId: string,
  definition: RoomDefinition,
): Promise<void> {
  await db.transaction(async (tx) => {
    const room = await upsertRoom(tx, ownerId, definition);
    for (const agent of definition.agents) {
      await upsertAgent(tx, room.id, agent);
    }
  });
}

function describeFailure(error: unknown): string {
  return error instanceof DefinitionError ? error.message : errorNameOf(error);
}

async function main(): Promise<void> {
  const connection = createDatabase(readDatabaseUrlForScript());
  try {
    const definition = await loadRoomDefinition(YOUTUBE_ROOM_FOLDER);
    await seedRoom(connection.db, LOCAL_USER_ID, definition);
    console.log(seededMessage(definition.name, definition.agents.length));
  } catch (error) {
    console.error(`${SEED_FAILED_PREFIX}: ${describeFailure(error)}`);
    process.exitCode = 1;
  } finally {
    await connection.close();
  }
}

if (isEntryPoint(import.meta.url)) {
  void main();
}
