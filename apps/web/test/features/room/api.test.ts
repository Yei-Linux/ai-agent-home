import type { UIMessage } from "ai";
import { describe, expect, it, vi } from "vitest";

import { createAgentTransport } from "../../../features/room/api";

describe("createAgentTransport", () => {
  it("posts only the last message to the agent's path on the same origin", async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => new Response("", { status: 200 }));
    const transport = createAgentTransport("room-1", "agent-1", fetchFn);
    const messages: UIMessage[] = [
      { id: "m1", role: "user", parts: [{ type: "text", text: "first" }] },
      { id: "m2", role: "assistant", parts: [{ type: "text", text: "answer" }] },
      { id: "m3", role: "user", parts: [{ type: "text", text: "second" }] },
    ];

    await transport.sendMessages({
      trigger: "submit-message",
      chatId: "agent-1",
      messageId: undefined,
      messages,
      abortSignal: undefined,
    });

    const [url, init] = fetchFn.mock.calls[0] ?? [];
    expect(url).toBe("/api/rooms/room-1/agents/agent-1/messages");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({ message: messages[2] });
  });
});
