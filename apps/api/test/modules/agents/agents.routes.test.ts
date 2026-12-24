import type { FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createTestDatabase, type TestDatabase } from "../../support/test-database";
import { buildTestApp, UnusedModelRegistry } from "../../support/test-app";
import { insertAgent, insertRoom, OTHER_OWNER_ID } from "../../support/fixtures";

const SECRET_INSTRUCTIONS = "SECRET-INSTRUCTIONS-the-agent-must-never-reveal-this-text";

describe("GET /api/rooms/:roomId/agents", () => {
  let testDatabase: TestDatabase;
  let app: FastifyInstance;

  beforeEach(async () => {
    testDatabase = await createTestDatabase();
    app = buildTestApp(testDatabase.db, new UnusedModelRegistry());
    await app.ready();
  });

  afterEach(async () => {
    await app.close();
    await testDatabase.close();
  });

  async function seedRoomWithAgents() {
    const room = await insertRoom(testDatabase.db);
    await insertAgent(testDatabase.db, room.id, {
      key: "planner",
      position: 3,
      name: "Planner",
      role: "Media planner",
      instructions: SECRET_INSTRUCTIONS,
    });
    await insertAgent(testDatabase.db, room.id, {
      key: "researcher",
      position: 1,
      name: "Researcher",
      role: "Topic researcher",
      instructions: SECRET_INSTRUCTIONS,
    });
    await insertAgent(testDatabase.db, room.id, {
      key: "writer",
      position: 2,
      name: "Writer",
      role: "Scriptwriter",
      instructions: SECRET_INSTRUCTIONS,
    });
    return room;
  }

  it("lists the agents in their defined order with only id, name and role", async () => {
    const room = await seedRoomWithAgents();

    const response = await app.inject({ method: "GET", url: `/api/rooms/${room.id}/agents` });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.nextCursor).toBeNull();
    expect(body.items.map((item: { role: string }) => item.role)).toEqual([
      "Topic researcher",
      "Scriptwriter",
      "Media planner",
    ]);
    for (const item of body.items) {
      expect(Object.keys(item).sort()).toEqual(["id", "name", "role"]);
    }
  });

  it("does not expose the instructions or the model anywhere in the response", async () => {
    const room = await seedRoomWithAgents();

    const response = await app.inject({ method: "GET", url: `/api/rooms/${room.id}/agents` });

    expect(response.body).not.toContain(SECRET_INSTRUCTIONS);
    expect(response.body).not.toContain("instructions");
    expect(response.body).not.toContain("anthropic");
    expect(JSON.stringify(response.headers)).not.toContain(SECRET_INSTRUCTIONS);
  });

  it("answers 404 ROOM_NOT_FOUND for a Room of another owner", async () => {
    const foreign = await insertRoom(testDatabase.db, { ownerId: OTHER_OWNER_ID });

    const response = await app.inject({ method: "GET", url: `/api/rooms/${foreign.id}/agents` });

    expect(response.statusCode).toBe(404);
    expect(response.json().error.code).toBe("ROOM_NOT_FOUND");
  });

  it("answers the same body for a Room that does not exist as for a Room of another owner", async () => {
    const foreign = await insertRoom(testDatabase.db, { ownerId: OTHER_OWNER_ID });

    const ofOther = await app.inject({ method: "GET", url: `/api/rooms/${foreign.id}/agents` });
    const missing = await app.inject({
      method: "GET",
      url: "/api/rooms/33333333-3333-4333-8333-333333333333/agents",
    });

    expect(missing.statusCode).toBe(404);
    expect(missing.body).toBe(ofOther.body);
  });

  it("answers 400 VALIDATION_FAILED for a malformed Room id", async () => {
    const response = await app.inject({ method: "GET", url: "/api/rooms/not-a-uuid/agents" });

    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe("VALIDATION_FAILED");
  });
});
