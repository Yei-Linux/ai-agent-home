import { request as httpRequest } from "node:http";
import type { AddressInfo } from "node:net";

import type { FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { messages } from "../../../src/db/schema";
import { createTestDatabase, type TestDatabase } from "../../support/test-database";
import { insertAgent, insertRoom, OTHER_OWNER_ID } from "../../support/fixtures";
import { buildTestApp } from "../../support/test-app";
import { gatedModel, registryOf, textModel } from "../../support/mock-models";

const JSON_HEADERS = { "content-type": "application/json" };

const body = (text: string, overrides: Record<string, unknown> = {}) => ({
  message: { id: "client-chosen-id", role: "user", parts: [{ type: "text", text }], ...overrides },
});

function eventsOf(responseBody: string): { type: string; [key: string]: unknown }[] {
  return responseBody
    .split("\n")
    .filter((line) => line.startsWith("data: ") && line !== "data: [DONE]")
    .map((line) => JSON.parse(line.slice("data: ".length)));
}

describe("the messages routes", () => {
  let testDatabase: TestDatabase;
  let app: FastifyInstance | undefined;

  beforeEach(async () => {
    testDatabase = await createTestDatabase();
  });

  afterEach(async () => {
    await app?.close();
    await testDatabase.close();
  });

  async function seed() {
    const room = await insertRoom(testDatabase.db);
    const writer = await insertAgent(testDatabase.db, room.id, { key: "writer", position: 2 });
    const researcher = await insertAgent(testDatabase.db, room.id, {
      key: "researcher",
      position: 1,
    });
    return { room, writer, researcher };
  }

  async function start(model = textModel(["One ", "two ", "three"])) {
    const registry = registryOf(model);
    app = buildTestApp(testDatabase.db, registry);
    await app.ready();
    return { ...(await seed()), model };
  }

  const pathOf = (roomId: string, agentId: string) =>
    `/api/rooms/${roomId}/agents/${agentId}/messages`;

  const send = (roomId: string, agentId: string, payload: unknown) =>
    app!.inject({
      method: "POST",
      url: pathOf(roomId, agentId),
      headers: JSON_HEADERS,
      payload: payload as object,
    });

  describe("POST", () => {
    it("streams the answer with the headers a proxy needs", async () => {
      const { room, writer } = await start();

      const response = await send(room.id, writer.id, body("Hello"));

      expect(response.statusCode).toBe(200);
      expect(response.headers["cache-control"]).toBe("no-cache, no-transform");
      expect(response.headers["content-type"]).toContain("text/event-stream");
      expect(response.headers["x-accel-buffering"]).toBe("no");
      expect(response.headers["x-vercel-ai-ui-message-stream"]).toBe("v1");
    });

    it("sends the answer in more than one part", async () => {
      const { room, writer } = await start();

      const response = await send(room.id, writer.id, body("Hello"));

      const deltas = eventsOf(response.body).filter((event) => event.type === "text-delta");
      expect(deltas.length).toBeGreaterThan(1);
      expect(deltas.map((event) => event.delta).join("")).toBe("One two three");
    });

    it("keeps the conversation: a read returns the question and the streamed answer", async () => {
      const { room, writer } = await start();

      await send(room.id, writer.id, body("Hello"));
      const read = await app!.inject({ method: "GET", url: pathOf(room.id, writer.id) });

      await vi.waitFor(async () => {
        const items = (await app!.inject({ method: "GET", url: pathOf(room.id, writer.id) })).json()
          .items;
        expect(items).toHaveLength(2);
      });
      const { items, nextCursor } = (
        await app!.inject({ method: "GET", url: pathOf(room.id, writer.id) })
      ).json();
      expect(read.statusCode).toBe(200);
      expect(nextCursor).toBeNull();
      expect(items.map((item: { role: string }) => item.role)).toEqual(["user", "assistant"]);
      expect(items[0].parts).toEqual([{ type: "text", text: "Hello" }]);
      expect(items[1].parts).toEqual([{ type: "text", text: "One two three" }]);
      for (const item of items) {
        expect(Object.keys(item).sort()).toEqual(["createdAt", "id", "parts", "role"]);
      }
    });

    it("saves the whole answer and frees the conversation when the client drops the connection", async () => {
      const { model, open } = gatedModel(["One ", "two ", "three"]);
      const { room, writer } = await start(model);
      await app!.listen({ port: 0, host: "127.0.0.1" });
      const { port } = app!.server.address() as AddressInfo;

      await new Promise<void>((resolve, reject) => {
        const request = httpRequest(
          {
            host: "127.0.0.1",
            port,
            method: "POST",
            path: pathOf(room.id, writer.id),
            headers: JSON_HEADERS,
          },
          (response) => {
            response.once("data", () => {
              request.destroy();
              resolve();
            });
          },
        );
        request.on("error", () => {});
        request.setTimeout(5_000, () => reject(new Error("no data arrived")));
        request.end(JSON.stringify(body("Hello")));
      });
      open();

      await vi.waitFor(async () => {
        const stored = await testDatabase.db.select().from(messages);
        expect(stored.map((message) => message.role)).toEqual(["user", "assistant"]);
      });
      const [, answer] = await testDatabase.db.select().from(messages);
      expect(answer!.parts).toEqual([{ type: "text", text: "One two three" }]);
      await vi.waitFor(async () => {
        const next = await send(room.id, writer.id, body("Hello again"));
        expect(next.statusCode).toBe(200);
      });
    });

    describe("validation", () => {
      const invalid: [string, unknown][] = [["a message of only spaces", body("   ")]];

      it.each(invalid)(
        "answers 400 VALIDATION_FAILED for %s without calling the model",
        async (_name, payload) => {
          const { room, writer, model } = await start();

          const response = await send(room.id, writer.id, payload);

          expect(response.statusCode).toBe(400);
          expect(response.json().error.code).toBe("VALIDATION_FAILED");
          expect(model.doStreamCalls).toHaveLength(0);
          expect(await testDatabase.db.select().from(messages)).toEqual([]);
        },
      );

      it("answers 400 for a malformed id and for a body that is not JSON", async () => {
        const { room, writer, model } = await start();

        const badId = await send("not-a-uuid", writer.id, body("hi"));
        const notJson = await app!.inject({
          method: "POST",
          url: pathOf(room.id, writer.id),
          headers: JSON_HEADERS,
          payload: "{broken",
        });

        expect(badId.statusCode).toBe(400);
        expect(badId.json().error.code).toBe("VALIDATION_FAILED");
        expect(notJson.statusCode).toBe(400);
        expect(model.doStreamCalls).toHaveLength(0);
      });
    });
  });

  describe("access", () => {
    it("answers 404 AGENT_NOT_FOUND for an agent of another Room, on read and on send", async () => {
      const { room } = await start();
      const otherRoom = await insertRoom(testDatabase.db, { key: "other" });
      const foreignAgent = await insertAgent(testDatabase.db, otherRoom.id);

      const read = await app!.inject({ method: "GET", url: pathOf(room.id, foreignAgent.id) });
      const write = await send(room.id, foreignAgent.id, body("hi"));

      for (const response of [read, write]) {
        expect(response.statusCode).toBe(404);
        expect(response.json().error.code).toBe("AGENT_NOT_FOUND");
      }
    });

    it("answers 404 ROOM_NOT_FOUND on every messages route for a Room of another owner", async () => {
      const { model } = await start();
      const foreign = await insertRoom(testDatabase.db, {
        key: "foreign",
        ownerId: OTHER_OWNER_ID,
      });
      const foreignAgent = await insertAgent(testDatabase.db, foreign.id);

      const agents = await app!.inject({ method: "GET", url: `/api/rooms/${foreign.id}/agents` });
      const read = await app!.inject({ method: "GET", url: pathOf(foreign.id, foreignAgent.id) });
      const write = await send(foreign.id, foreignAgent.id, body("hi"));

      for (const response of [agents, read, write]) {
        expect(response.statusCode).toBe(404);
        expect(response.json().error.code).toBe("ROOM_NOT_FOUND");
      }
      expect(model.doStreamCalls).toHaveLength(0);
      expect(await testDatabase.db.select().from(messages)).toEqual([]);
    });
  });

  describe("GET", () => {
    it("returns an empty list before any message", async () => {
      const { room, writer } = await start();

      const response = await app!.inject({ method: "GET", url: pathOf(room.id, writer.id) });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({ items: [], nextCursor: null });
    });
  });
});
