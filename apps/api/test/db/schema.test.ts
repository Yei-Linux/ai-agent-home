import { eq, sql } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import type { Database } from "../../src/db/client";
import { agents, conversations, messages, rooms } from "../../src/db/schema";
import { insertAgent, insertConversation, insertRoom, OTHER_OWNER_ID } from "../support/fixtures";
import { createTestDatabase, type TestDatabase } from "../support/test-database";

describe("database schema", () => {
  let testDatabase: TestDatabase;
  let db: Database;

  beforeEach(async () => {
    testDatabase = await createTestDatabase();
    db = testDatabase.db;
  });

  afterEach(async () => {
    await testDatabase.close();
  });

  it("rejects a Room without an owner", async () => {
    await expect(db.execute(sql`insert into rooms (name) values ('No owner')`)).rejects.toThrow();
  });

  it("rejects two Rooms with the same owner and key", async () => {
    await insertRoom(db);

    await expect(insertRoom(db)).rejects.toThrow();
  });

  it("allows the same key for different owners and any number of Rooms without a key", async () => {
    await insertRoom(db);
    await insertRoom(db, { ownerId: OTHER_OWNER_ID });
    await insertRoom(db, { key: null });
    await insertRoom(db, { key: null });

    expect(await db.select().from(rooms)).toHaveLength(4);
  });

  it("rejects two agents with the same key in a Room, and allows it in another Room", async () => {
    const room = await insertRoom(db);
    const otherRoom = await insertRoom(db, { key: "other" });
    await insertAgent(db, room.id);

    await expect(insertAgent(db, room.id)).rejects.toThrow();
    await expect(insertAgent(db, otherRoom.id)).resolves.toBeDefined();
  });

  it("rejects a second conversation for the same agent and owner", async () => {
    const room = await insertRoom(db);
    const agent = await insertAgent(db, room.id);
    await insertConversation(db, room.id, agent.id);

    await expect(insertConversation(db, room.id, agent.id)).rejects.toThrow();
  });

  it.each(["system"])("rejects the message role %j", async (role) => {
    const room = await insertRoom(db);
    const agent = await insertAgent(db, room.id);
    const conversation = await insertConversation(db, room.id, agent.id);

    await expect(
      db.execute(
        sql`insert into messages (id, conversation_id, role, parts) values ('m1', ${conversation.id}, ${role}, '[]')`,
      ),
    ).rejects.toThrow();
  });

  it("gives messages increasing sequence numbers", async () => {
    const room = await insertRoom(db);
    const agent = await insertAgent(db, room.id);
    const conversation = await insertConversation(db, room.id, agent.id);

    await db.insert(messages).values([
      { id: "a", conversationId: conversation.id, role: "user", parts: [] },
      { id: "b", conversationId: conversation.id, role: "assistant", parts: [] },
    ]);

    const saved = await db.select().from(messages).orderBy(messages.seq);
    expect(saved.map((message) => message.id)).toEqual(["a", "b"]);
    const [first, second] = saved;
    expect(second?.seq).toBeGreaterThan(first?.seq ?? Infinity);
  });

  it("removes the agents, conversations and messages of a deleted Room", async () => {
    const room = await insertRoom(db);
    const agent = await insertAgent(db, room.id);
    const conversation = await insertConversation(db, room.id, agent.id);
    await db
      .insert(messages)
      .values({ id: "m1", conversationId: conversation.id, role: "user", parts: [] });
    const survivor = await insertRoom(db, { key: "survivor" });

    await db.delete(rooms).where(eq(rooms.id, room.id));

    expect(await db.select().from(agents)).toEqual([]);
    expect(await db.select().from(conversations)).toEqual([]);
    expect(await db.select().from(messages)).toEqual([]);
    expect(await db.select().from(rooms)).toEqual([survivor]);
  });
});
