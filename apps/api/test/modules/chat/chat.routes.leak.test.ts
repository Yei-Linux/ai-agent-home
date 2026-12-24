import { Writable } from "node:stream";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createTestDatabase, type TestDatabase } from "../../support/test-database";
import { insertAgent, insertRoom } from "../../support/fixtures";
import { Secret } from "../../../src/shared/secret";
import { buildTestApp } from "../../support/test-app";
import { failingModel, midStreamFailingModel, registryOf } from "../../support/mock-models";

const TEST_KEY = "sk-ant-test-LEAKCHECK-0123456789";

function providerErrorWithKey(): Error {
  const error = new Error(`401 invalid x-api-key: ${TEST_KEY}`);
  error.name = "APICallError";
  return Object.assign(error, {
    statusCode: 401,
    responseBody: `{"error":"bad key ${TEST_KEY}"}`,
    requestHeaders: { "x-api-key": TEST_KEY },
  });
}

describe("the model key never leaves the API", () => {
  let testDatabase: TestDatabase;

  beforeEach(async () => {
    testDatabase = await createTestDatabase();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await testDatabase.close();
  });

  const failures = [
    ["the call fails", () => failingModel(providerErrorWithKey())],
    ["the stream fails after some text", () => midStreamFailingModel(providerErrorWithKey())],
  ] as const;

  it.each(failures)(
    "is absent from every output when %s with an error that contains it",
    async (_name, createModel) => {
      const logged: string[] = [];
      const logStream = new Writable({
        write(chunk, _encoding, callback) {
          logged.push(String(chunk));
          callback();
        },
      });
      const consoleErrors = vi.spyOn(console, "error").mockImplementation(() => {});
      const consoleWarnings = vi.spyOn(console, "warn").mockImplementation(() => {});
      const stderrWrites = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
      const secret = new Secret(TEST_KEY);

      const room = await insertRoom(testDatabase.db);
      const agent = await insertAgent(testDatabase.db, room.id);
      const app = buildTestApp(testDatabase.db, registryOf(createModel()), {
        logger: { level: "info", stream: logStream },
      });
      const path = `/api/rooms/${room.id}/agents/${agent.id}/messages`;

      const answer = await app.inject({
        method: "POST",
        url: path,
        headers: { "content-type": "application/json" },
        payload: { message: { role: "user", parts: [{ type: "text", text: "Hello" }] } },
      });
      const read = await app.inject({ method: "GET", url: path });
      const again = await app.inject({
        method: "POST",
        url: path,
        headers: { "content-type": "application/json" },
        payload: { message: { role: "user", parts: [{ type: "text", text: "Again" }] } },
      });
      await app.close();

      expect(answer.body).toContain("MODEL_UNAVAILABLE");
      expect(answer.body).not.toContain(TEST_KEY);
      expect(again.statusCode).toBe(200);
      expect(again.body).not.toContain(TEST_KEY);
      expect(JSON.stringify(answer.headers)).not.toContain(TEST_KEY);
      expect(read.body).not.toContain(TEST_KEY);
      expect(read.json().items.map((item: { role: string }) => item.role)).toEqual(["user"]);

      const log = logged.join("");
      expect(log).not.toContain(TEST_KEY);
      const failure = logged
        .flatMap((chunk) => chunk.split("\n"))
        .filter((line) => line.trim() !== "")
        .map((line) => JSON.parse(line) as Record<string, unknown>)
        .find((entry) => entry.msg === "model call failed");
      expect(failure).toMatchObject({ errorName: "APICallError", statusCode: 401 });
      const standardFields = ["level", "time", "pid", "hostname", "reqId", "msg"];
      expect(
        Object.keys(failure!)
          .filter((key) => !standardFields.includes(key))
          .sort(),
      ).toEqual(["errorName", "statusCode"]);

      for (const spy of [consoleErrors, consoleWarnings, stderrWrites]) {
        expect(JSON.stringify(spy.mock.calls)).not.toContain(TEST_KEY);
      }
      expect(consoleErrors).not.toHaveBeenCalled();

      expect(JSON.stringify({ key: secret })).not.toContain(TEST_KEY);
    },
  );
});
