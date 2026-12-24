import { afterEach, beforeEach, describe, expect, it } from "vitest";

import type { Database } from "../../../src/db/client";
import { createTestDatabase, type TestDatabase } from "../../support/test-database";
import { insertAgent, insertRoom, OTHER_OWNER_ID, OWNER_ID } from "../../support/fixtures";
import { PostgresConversationRepository } from "../../../src/modules/chat/chat.repository";

describe("conversation repository", () => {
  let testDatabase: TestDatabase;
  let db: Database;

  beforeEach(async () => {
    testDatabase = await createTestDatabase();
    db = testDatabase.db;
  });

  afterEach(async () => {
    await testDatabase.close();
  });

  const text = (value: string) => [{ type: "text" as const, text: value }];

  it("keeps the order of messages saved at the same instant", async () => {
    const room = await insertRoom(db);
    const agent = await insertAgent(db, room.id);
    const repository = new PostgresConversationRepository(db);
    const conversation = await repository.findOrCreateConversation(room.id, agent.id, OWNER_ID);

    await db.execute(
      `insert into messages (id, conversation_id, role, parts) values
       ('z-first', '${conversation.id}', 'user', '[]'),
       ('a-second', '${conversation.id}', 'assistant', '[]'),
       ('m-third', '${conversation.id}', 'user', '[]')`,
    );

    const saved = await repository.listMessages(conversation.id);
    expect(saved.map((message) => message.id)).toEqual(["z-first", "a-second", "m-third"]);
  });

  it("appends a message and returns it with its parts and date", async () => {
    const room = await insertRoom(db);
    const agent = await insertAgent(db, room.id);
    const repository = new PostgresConversationRepository(db);
    const conversation = await repository.findOrCreateConversation(room.id, agent.id, OWNER_ID);

    const saved = await repository.appendMessage(conversation.id, {
      id: "m1",
      role: "user",
      parts: text("Hello"),
    });

    expect(saved).toMatchObject({ id: "m1", role: "user", parts: text("Hello") });
    expect(saved.createdAt).toBeInstanceOf(Date);
    expect(await repository.listMessages(conversation.id)).toEqual([saved]);
  });

  it("returns the same conversation for the same agent and owner", async () => {
    const room = await insertRoom(db);
    const agent = await insertAgent(db, room.id);
    const repository = new PostgresConversationRepository(db);

    const first = await repository.findOrCreateConversation(room.id, agent.id, OWNER_ID);
    const second = await repository.findOrCreateConversation(room.id, agent.id, OWNER_ID);

    expect(second.id).toBe(first.id);
  });

  it("creates one conversation even when two requests arrive together", async () => {
    const room = await insertRoom(db);
    const agent = await insertAgent(db, room.id);
    const repository = new PostgresConversationRepository(db);

    const [a, b] = await Promise.all([
      repository.findOrCreateConversation(room.id, agent.id, OWNER_ID),
      repository.findOrCreateConversation(room.id, agent.id, OWNER_ID),
    ]);

    expect(a.id).toBe(b.id);
  });

  it("keeps the conversations of different agents and different owners separate", async () => {
    const room = await insertRoom(db);
    const researcher = await insertAgent(db, room.id, { key: "researcher" });
    const writer = await insertAgent(db, room.id, { key: "writer" });
    const repository = new PostgresConversationRepository(db);

    const ofResearcher = await repository.findOrCreateConversation(
      room.id,
      researcher.id,
      OWNER_ID,
    );
    const ofWriter = await repository.findOrCreateConversation(room.id, writer.id, OWNER_ID);
    const ofOtherOwner = await repository.findOrCreateConversation(
      room.id,
      researcher.id,
      OTHER_OWNER_ID,
    );
    await repository.appendMessage(ofResearcher.id, { id: "m1", role: "user", parts: text("hi") });

    expect(new Set([ofResearcher.id, ofWriter.id, ofOtherOwner.id]).size).toBe(3);
    expect(await repository.listMessages(ofWriter.id)).toEqual([]);
    expect(await repository.listMessages(ofOtherOwner.id)).toEqual([]);
  });

  it("refuses a message id that is already used", async () => {
    const room = await insertRoom(db);
    const agent = await insertAgent(db, room.id);
    const repository = new PostgresConversationRepository(db);
    const conversation = await repository.findOrCreateConversation(room.id, agent.id, OWNER_ID);
    await repository.appendMessage(conversation.id, { id: "m1", role: "user", parts: text("a") });

    await expect(
      repository.appendMessage(conversation.id, { id: "m1", role: "user", parts: text("b") }),
    ).rejects.toThrow();
  });
});
