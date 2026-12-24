import type { Database } from "../../src/db/client";
import { agents, conversations, rooms } from "../../src/db/schema";
import { requireRow } from "../../src/shared/require-row";

export const OWNER_ID = "00000000-0000-4000-8000-000000000001";
export const OTHER_OWNER_ID = "00000000-0000-4000-8000-000000000002";

export async function insertRoom(db: Database, values: Partial<typeof rooms.$inferInsert> = {}) {
  const rows = await db
    .insert(rooms)
    .values({ ownerId: OWNER_ID, key: "room", name: "Room", ...values })
    .returning();
  return requireRow(rows);
}

export async function insertAgent(
  db: Database,
  roomId: string,
  values: Partial<typeof agents.$inferInsert> = {},
) {
  const rows = await db
    .insert(agents)
    .values({
      roomId,
      key: "agent",
      position: 1,
      name: "Agent",
      role: "Role",
      instructions: "Instructions",
      modelProvider: "anthropic",
      modelName: "model",
      ...values,
    })
    .returning();
  return requireRow(rows);
}

export async function insertConversation(
  db: Database,
  roomId: string,
  agentId: string,
  ownerId: string = OWNER_ID,
) {
  const rows = await db.insert(conversations).values({ roomId, agentId, ownerId }).returning();
  return requireRow(rows);
}
