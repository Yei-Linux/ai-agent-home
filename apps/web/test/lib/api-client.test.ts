import { describe, expect, it, vi } from "vitest";

import { ApiClient } from "../../lib/api-client";
import { ApiRequestError } from "../../lib/api-errors";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function clientWith(fetchFn: typeof fetch, timeoutMs?: number) {
  return new ApiClient("http://api.test", fetchFn, timeoutMs);
}

describe("api client", () => {
  it("lists the rooms from the API address", async () => {
    const fetchFn = vi.fn<typeof fetch>(async () =>
      jsonResponse({ items: [{ id: "r1", name: "YouTube Room" }], nextCursor: null }),
    );

    const rooms = await clientWith(fetchFn).listRooms();

    expect(rooms).toEqual([{ id: "r1", name: "YouTube Room" }]);
    expect(fetchFn.mock.calls[0]?.[0]).toBe("http://api.test/api/rooms");
  });

  it("lists the agents of a room and keeps only the public fields", async () => {
    const fetchFn = vi.fn<typeof fetch>(async () =>
      jsonResponse({
        items: [{ id: "a1", name: "Researcher", role: "Topic researcher", extra: "x" }],
        nextCursor: null,
      }),
    );

    const agents = await clientWith(fetchFn).listAgents("r1");

    expect(agents).toEqual([{ id: "a1", name: "Researcher", role: "Topic researcher" }]);
    expect(fetchFn.mock.calls[0]?.[0]).toBe("http://api.test/api/rooms/r1/agents");
  });

  it("lists the saved messages of an agent in the order the API gives", async () => {
    const fetchFn = vi.fn<typeof fetch>(async () =>
      jsonResponse({
        items: [
          {
            id: "m1",
            role: "user",
            parts: [{ type: "text", text: "Hi" }],
            createdAt: "2026-01-01",
          },
          {
            id: "m2",
            role: "assistant",
            parts: [{ type: "text", text: "Hello" }],
            createdAt: "2026-01-01",
          },
        ],
        nextCursor: null,
      }),
    );

    const messages = await clientWith(fetchFn).listMessages("r1", "a1");

    expect(messages.map((message) => message.id)).toEqual(["m1", "m2"]);
    expect(messages[1]).toEqual({
      id: "m2",
      role: "assistant",
      parts: [{ type: "text", text: "Hello" }],
    });
    expect(fetchFn.mock.calls[0]?.[0]).toBe("http://api.test/api/rooms/r1/agents/a1/messages");
  });

  it("encodes identifiers so they cannot change the path", async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => jsonResponse({ items: [], nextCursor: null }));

    await clientWith(fetchFn).listAgents("../x?y");

    expect(fetchFn.mock.calls[0]?.[0]).toBe("http://api.test/api/rooms/..%2Fx%3Fy/agents");
  });

  it("raises an error when the API answers a status other than 200", async () => {
    const fetchFn = vi.fn<typeof fetch>(async () =>
      jsonResponse({ error: { code: "X", message: "secret detail" } }, 500),
    );

    const result = clientWith(fetchFn).listRooms();

    await expect(result).rejects.toBeInstanceOf(ApiRequestError);
    await expect(result).rejects.toThrow("status 500");
  });

  it("raises an error when the API cannot be reached, without the cause", async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => {
      throw new TypeError("connect ECONNREFUSED 127.0.0.1:3001");
    });

    const result = clientWith(fetchFn).listRooms();

    await expect(result).rejects.toBeInstanceOf(ApiRequestError);
    await expect(result).rejects.not.toThrow(/ECONNREFUSED/);
  });

  it("gives up after the timeout", async () => {
    const fetchFn = vi.fn<typeof fetch>(
      (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(new DOMException("aborted", "TimeoutError")),
          );
        }),
    );

    const result = clientWith(fetchFn, 20).listRooms();

    await expect(result).rejects.toBeInstanceOf(ApiRequestError);
  });

  it.each([
    ["a body that is not JSON", new Response("<html>", { status: 200 })],
    ["a body without items", jsonResponse({ rooms: [] })],
    ["a room without a name", jsonResponse({ items: [{ id: "r1" }] })],
  ])("raises an error for %s", async (_label, response) => {
    const fetchFn = vi.fn<typeof fetch>(async () => response);

    await expect(clientWith(fetchFn).listRooms()).rejects.toBeInstanceOf(ApiRequestError);
  });

  it("raises an error for a message with a part that is not text", async () => {
    const fetchFn = vi.fn<typeof fetch>(async () =>
      jsonResponse({ items: [{ id: "m1", role: "user", parts: [{ type: "file", url: "x" }] }] }),
    );

    await expect(clientWith(fetchFn).listMessages("r1", "a1")).rejects.toBeInstanceOf(
      ApiRequestError,
    );
  });
});
