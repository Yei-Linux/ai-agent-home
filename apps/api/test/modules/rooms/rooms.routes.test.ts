import type { FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { buildServer } from "../../../src/app";
import { buildTestApp, UnusedModelRegistry } from "../../support/test-app";
import { createTestDatabase, type TestDatabase } from "../../support/test-database";
import { insertRoom, OTHER_OWNER_ID } from "../../support/fixtures";
import { AgentService } from "../../../src/modules/agents";
import { ChatService, InMemoryConversationGuard } from "../../../src/modules/chat";
import { RoomService } from "../../../src/modules/rooms/rooms.service";

describe("GET /api/rooms", () => {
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

  it("lists the Room of the current user with only id and name", async () => {
    const room = await insertRoom(testDatabase.db, { name: "YouTube Room" });

    const response = await app.inject({ method: "GET", url: "/api/rooms" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      items: [{ id: room.id, name: "YouTube Room" }],
      nextCursor: null,
    });
  });

  it("lists nothing when the user has no Room", async () => {
    const response = await app.inject({ method: "GET", url: "/api/rooms" });

    expect(response.json()).toEqual({ items: [], nextCursor: null });
  });

  it("does not list the Room of another owner", async () => {
    const own = await insertRoom(testDatabase.db, { key: "own" });
    const foreign = await insertRoom(testDatabase.db, { key: "foreign", ownerId: OTHER_OWNER_ID });

    const response = await app.inject({ method: "GET", url: "/api/rooms" });

    const ids = response.json().items.map((item: { id: string }) => item.id);
    expect(ids).toEqual([own.id]);
    expect(response.body).not.toContain(foreign.id);
  });

  it("ignores a header that names another user", async () => {
    const own = await insertRoom(testDatabase.db, { key: "own" });
    await insertRoom(testDatabase.db, { key: "foreign", ownerId: OTHER_OWNER_ID });

    const response = await app.inject({
      method: "GET",
      url: "/api/rooms",
      headers: { "x-user-id": OTHER_OWNER_ID },
    });

    expect(response.json().items).toEqual([{ id: own.id, name: "Room" }]);
  });
});

describe("a database failure", () => {
  it("answers a generic 500 that shows no address and no SQL", async () => {
    const failing = new Error(
      "connect ECONNREFUSED postgres://agent_house:fake-password@localhost:5432/agent_house: select * from rooms",
    );
    const roomService = new RoomService({
      repository: {
        listByOwner: async () => {
          throw failing;
        },
        findOwned: async () => {
          throw failing;
        },
      },
    });
    const agentService = new AgentService({
      repository: { listByRoom: async () => [], findInRoom: async () => null },
      rooms: roomService,
    });
    const failingConversations = {
      findOrCreateConversation: async () => {
        throw failing;
      },
      listMessages: async () => [],
      appendMessage: async () => {
        throw failing;
      },
    };
    const chatService = new ChatService({
      agents: agentService,
      conversations: failingConversations,
      models: new UnusedModelRegistry(),
      guard: new InMemoryConversationGuard(),
    });
    const app = buildServer({ services: { roomService, agentService, chatService } });

    const response = await app.inject({ method: "GET", url: "/api/rooms" });

    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({
      error: { code: "INTERNAL_ERROR", message: "Something went wrong" },
    });
    for (const fragment of ["postgres://", "fake-password", "select", "ECONNREFUSED"]) {
      expect(response.body).not.toContain(fragment);
    }
    await app.close();
  });
});
