import { cp, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { asc, eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { loadRoomDefinition } from "../../src/modules/agents";
import { LOCAL_USER_ID } from "../../src/shared/current-user.constants";
import type { Database } from "../../src/db/client";
import { agents, conversations, rooms } from "../../src/db/schema";
import { seedRoom } from "../../src/db/seed";
import { createTestDatabase, type TestDatabase } from "../support/test-database";
import { insertConversation } from "../support/fixtures";

const YOUTUBE_ROOM = fileURLToPath(new URL("../../agents/youtube-room", import.meta.url));

describe("seedRoom", () => {
  let testDatabase: TestDatabase;
  let db: Database;
  let folder: string;

  beforeEach(async () => {
    testDatabase = await createTestDatabase();
    db = testDatabase.db;
    folder = await mkdtemp(join(tmpdir(), "seed-test-"));
    await cp(YOUTUBE_ROOM, folder, { recursive: true });
  });

  afterEach(async () => {
    await testDatabase.close();
    await rm(folder, { recursive: true, force: true });
  });

  const seed = async () => seedRoom(db, LOCAL_USER_ID, await loadRoomDefinition(folder));
  const storedAgents = () => db.select().from(agents).orderBy(asc(agents.position));

  it("creates one Room owned by the local user with three agents in order", async () => {
    await seed();

    const storedRooms = await db.select().from(rooms);
    expect(storedRooms).toHaveLength(1);
    expect(storedRooms[0]).toMatchObject({ ownerId: LOCAL_USER_ID, key: "youtube-room" });
    expect((await storedAgents()).map((agent) => agent.role)).toEqual([
      "Topic researcher",
      "Scriptwriter",
      "Media planner",
    ]);
  });

  it("stores every field of an agent", async () => {
    await seed();

    const [researcher] = await storedAgents();
    expect(researcher).toMatchObject({
      key: "topic-researcher",
      name: "Researcher",
      modelProvider: "anthropic",
      modelName: "claude-sonnet-5-5",
    });
    expect(researcher!.instructions).toContain("topic researcher");
  });

  it("creates no duplicates when run twice", async () => {
    await seed();
    await seed();

    expect(await db.select().from(rooms)).toHaveLength(1);
    expect(await storedAgents()).toHaveLength(3);
  });

  it("applies changed instructions and keeps the conversation", async () => {
    await seed();
    const [room] = await db.select().from(rooms);
    const writer = (await storedAgents()).find((agent) => agent.key === "scriptwriter")!;
    const conversation = await insertConversation(db, room!.id, writer.id);

    await writeFile(join(folder, "scriptwriter.md"), "New instructions for the scriptwriter.");
    await seed();

    const updated = (await storedAgents()).find((agent) => agent.key === "scriptwriter")!;
    expect(updated.id).toBe(writer.id);
    expect(updated.instructions).toBe("New instructions for the scriptwriter.");
    const kept = await db.select().from(conversations).where(eq(conversations.agentId, writer.id));
    expect(kept.map((row) => row.id)).toEqual([conversation.id]);
  });

  it("creates a fourth agent from a fourth definition file with no code change", async () => {
    await seed();
    await writeFile(
      join(folder, "reviewer.json"),
      JSON.stringify({
        key: "reviewer",
        position: 4,
        name: "Reviewer",
        role: "Script reviewer",
        model: { provider: "anthropic", name: "claude-sonnet-5-5" },
      }),
    );
    await writeFile(join(folder, "reviewer.md"), "You review scripts.");

    await seed();

    expect((await storedAgents()).map((agent) => agent.key)).toEqual([
      "topic-researcher",
      "scriptwriter",
      "media-planner",
      "reviewer",
    ]);
  });

  it("leaves an agent that is not in the definition alone", async () => {
    await seed();
    const [room] = await db.select().from(rooms);
    await db.insert(agents).values({
      roomId: room!.id,
      key: "made-in-product",
      position: 9,
      name: "Custom",
      role: "Custom",
      instructions: "Mine",
      modelProvider: "anthropic",
      modelName: "claude-sonnet-5-5",
    });

    await seed();

    expect(await storedAgents()).toHaveLength(4);
  });

  it("stops with a clear error on a malformed file and writes nothing", async () => {
    await writeFile(join(folder, "scriptwriter.json"), "{broken");

    await expect(seed()).rejects.toThrow(/scriptwriter\.json/);
    expect(await db.select().from(rooms)).toEqual([]);
  });
});
