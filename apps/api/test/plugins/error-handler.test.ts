import Fastify, { type FastifyInstance } from "fastify";
import { Writable } from "node:stream";
import { afterEach, describe, expect, it } from "vitest";
import { z } from "zod";

import {
  AgentNotFoundError,
  ConversationBusyError,
  RoomNotFoundError,
} from "../../src/shared/errors";
import { registerErrorHandler } from "../../src/plugins/error-handler";

const LEAKY_MESSAGE =
  "select * from rooms where owner = $1 at /Users/dev/app/src/db.ts postgres://agent_house:fake-password@localhost:5432/agent_house";

function buildApp(throwing: () => unknown): { app: FastifyInstance; logLines: string[] } {
  const logLines: string[] = [];
  const stream = new Writable({
    write(chunk, _encoding, callback) {
      logLines.push(String(chunk));
      callback();
    },
  });
  const app = Fastify({ logger: { level: "info", stream } });
  registerErrorHandler(app);
  app.get("/boom", async () => {
    throw throwing();
  });
  app.post("/body", async () => ({ ok: true }));
  return { app, logLines };
}

describe("the error handler", () => {
  let app: FastifyInstance;

  afterEach(async () => {
    await app.close();
  });

  async function call(throwing: () => unknown) {
    const built = buildApp(throwing);
    app = built.app;
    const response = await app.inject({ method: "GET", url: "/boom" });
    return { response, logLines: built.logLines };
  }

  it.each([
    [() => new RoomNotFoundError(), 404, "ROOM_NOT_FOUND"],
    [() => new AgentNotFoundError(), 404, "AGENT_NOT_FOUND"],
    [() => new ConversationBusyError(), 409, "CONVERSATION_BUSY"],
  ])("maps a domain error to its status and code", async (create, status, code) => {
    const { response } = await call(create);

    expect(response.statusCode).toBe(status);
    expect(response.json()).toEqual({ error: { code, message: expect.any(String) } });
  });

  it("maps a zod failure to 400 VALIDATION_FAILED without echoing the input", async () => {
    const { response } = await call(() => {
      z.object({ id: z.uuid() }).parse({ id: "secret-looking-input" });
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      error: { code: "VALIDATION_FAILED", message: "The request is not valid" },
    });
    expect(response.body).not.toContain("secret-looking-input");
  });

  it("maps a body that is not JSON to 400 VALIDATION_FAILED", async () => {
    app = buildApp(() => undefined).app;

    const response = await app.inject({
      method: "POST",
      url: "/body",
      headers: { "content-type": "application/json" },
      payload: "{not json",
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe("VALIDATION_FAILED");
  });

  it("answers an unexpected error with a generic 500 that reveals nothing", async () => {
    const { response } = await call(() => new Error(LEAKY_MESSAGE));

    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({
      error: { code: "INTERNAL_ERROR", message: "Something went wrong" },
    });
    for (const fragment of ["select", "/Users/dev", "fake-password", "postgres://"]) {
      expect(response.body).not.toContain(fragment);
    }
  });

  it("logs only the name of an unexpected error", async () => {
    class DriverError extends Error {
      constructor() {
        super(LEAKY_MESSAGE);
        this.name = "DriverError";
      }
    }

    const { logLines } = await call(() => new DriverError());

    const log = logLines.join("");
    expect(log).toContain("DriverError");
    expect(log).not.toContain("fake-password");
    expect(log).not.toContain("select * from");
    expect(log).not.toContain("/Users/dev");
  });

  it("treats an error with a 4xx statusCode that is not Fastify's as a generic 500, logged by name only", async () => {
    class ProviderError extends Error {
      readonly statusCode = 401;
      constructor() {
        super(LEAKY_MESSAGE);
        this.name = "APICallError";
      }
    }

    const { response, logLines } = await call(() => new ProviderError());

    expect(response.statusCode).toBe(500);
    expect(response.json().error.code).toBe("INTERNAL_ERROR");
    expect(response.body).not.toContain("fake-password");
    const log = logLines.join("");
    expect(log).toContain("APICallError");
    expect(log).not.toContain("fake-password");
  });

  it("answers something that is not an Error with a generic 500", async () => {
    const { response } = await call(() => "a thrown string");

    expect(response.statusCode).toBe(500);
    expect(response.body).not.toContain("a thrown string");
  });
});
