import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { UIMessage } from "ai";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AgentChat } from "../../../../features/room/components/agent-chat";
import {
  createControlledTransport,
  finishAnswer,
  textAnswer,
} from "../../../support/fake-transport";

afterEach(cleanup);

const agent = { id: "a1", name: "Writer", role: "Scriptwriter" };

function renderChat(initialMessages: UIMessage[] = []) {
  const fake = createControlledTransport();
  const onStatusChange = vi.fn();
  render(
    <AgentChat
      agent={agent}
      roomId="room-1"
      initialMessages={initialMessages}
      createTransport={() => fake.transport}
      active
      onStatusChange={onStatusChange}
    />,
  );
  return { fake, onStatusChange };
}

function send(text: string) {
  fireEvent.change(screen.getByLabelText("Message to Writer"), { target: { value: text } });
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
}

describe("AgentChat", () => {
  it("shows the saved messages in order", () => {
    renderChat([
      { id: "m1", role: "user", parts: [{ type: "text", text: "Write a script" }] },
      { id: "m2", role: "assistant", parts: [{ type: "text", text: "Here it is" }] },
    ]);

    const items = screen.getAllByRole("listitem").map((item) => item.textContent);
    expect(items).toEqual(["YouWrite a script", "WriterHere it is"]);
  });

  it("shows the user's message at once and disables sending while the agent responds", async () => {
    const { fake, onStatusChange } = renderChat();

    send("Write a script");

    expect(await screen.findByText("Write a script")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Send" }) as HTMLButtonElement).disabled).toBe(true);
    await waitFor(() => expect(onStatusChange).toHaveBeenLastCalledWith("a1", "Responding"));
    await waitFor(() => expect(fake.sent).toHaveLength(1));
  });

  it("shows the answer growing and enables sending when it ends", async () => {
    const { fake, onStatusChange } = renderChat();
    send("Hi");
    await waitFor(() => expect(fake.sent).toHaveLength(1));

    await act(async () => fake.push(...textAnswer("t1", "Hel")));
    await screen.findByText("Hel");
    await act(async () => fake.push({ type: "text-delta", id: "t1", delta: "lo" }));
    await screen.findByText("Hello");
    expect((screen.getByRole("button", { name: "Send" }) as HTMLButtonElement).disabled).toBe(true);

    await act(async () => {
      fake.push(...finishAnswer("t1"));
      fake.close();
    });

    await waitFor(() =>
      expect((screen.getByRole("button", { name: "Send" }) as HTMLButtonElement).disabled).toBe(
        false,
      ),
    );
    expect(onStatusChange).toHaveBeenLastCalledWith("a1", "Ready");
  });

  it("does not send an empty message", () => {
    const { fake } = renderChat();

    send("   ");

    expect(fake.sent).toHaveLength(0);
  });

  it("sends only the last message to the transport, with the saved history kept apart", async () => {
    const { fake } = renderChat([
      { id: "m1", role: "user", parts: [{ type: "text", text: "old" }] },
      { id: "m2", role: "assistant", parts: [{ type: "text", text: "old answer" }] },
    ]);

    send("new");
    await waitFor(() => expect(fake.sent).toHaveLength(1));

    expect(fake.sent[0]?.at(-1)?.parts).toEqual([{ type: "text", text: "new" }]);
  });

  it("shows a generic failure, keeps the user's message and lets the user send again", async () => {
    const { fake } = renderChat();
    send("Write a script");
    await waitFor(() => expect(fake.sent).toHaveLength(1));

    await act(async () => {
      fake.push({ type: "start" }, { type: "error", errorText: "MODEL_UNAVAILABLE" });
      fake.close();
    });

    expect(await screen.findByText("The agent could not answer. Please try again.")).toBeTruthy();
    expect(screen.getByText("Write a script")).toBeTruthy();
    expect(screen.queryByText(/MODEL_UNAVAILABLE/)).toBeNull();
    await waitFor(() =>
      expect((screen.getByRole("button", { name: "Send" }) as HTMLButtonElement).disabled).toBe(
        false,
      ),
    );
  });

  it("shows a generic failure when the request itself fails", async () => {
    const failing = {
      sendMessages: async () => {
        throw new Error("connect ECONNREFUSED 127.0.0.1:3001");
      },
      reconnectToStream: async () => null,
    };
    render(
      <AgentChat
        agent={agent}
        roomId="room-1"
        initialMessages={[]}
        createTransport={() => failing}
        active
        onStatusChange={vi.fn()}
      />,
    );

    send("Hi");

    expect(await screen.findByText("The agent could not answer. Please try again.")).toBeTruthy();
    expect(screen.queryByText(/ECONNREFUSED/)).toBeNull();
    expect(screen.getByText("Hi")).toBeTruthy();
  });

  it("shows markup in an answer as text and runs no script", async () => {
    const { fake } = renderChat();
    send("Hi");
    await waitFor(() => expect(fake.sent).toHaveLength(1));

    await act(async () => {
      fake.push(...textAnswer("t1", "<script>alert(1)</script>"), ...finishAnswer("t1"));
      fake.close();
    });

    const text = await screen.findByText("<script>alert(1)</script>");
    expect(text.textContent).toBe("<script>alert(1)</script>");
    expect(document.querySelector("script")).toBeNull();
  });

  it("announces messages politely in a log region", () => {
    renderChat();

    const log = screen.getByRole("log");
    expect(log.getAttribute("aria-live")).toBe("polite");
  });

  it("marks the log as busy while the agent responds, so the answer is announced once it is finished", async () => {
    const { fake } = renderChat();
    expect(screen.getByRole("log").getAttribute("aria-busy")).toBe("false");

    send("Hi");
    await waitFor(() => expect(screen.getByRole("log").getAttribute("aria-busy")).toBe("true"));
    await waitFor(() => expect(fake.sent).toHaveLength(1));
    await act(async () => fake.push(...textAnswer("t1", "Hel")));
    expect(screen.getByRole("log").getAttribute("aria-busy")).toBe("true");

    await act(async () => {
      fake.push(...finishAnswer("t1"));
      fake.close();
    });

    await waitFor(() => expect(screen.getByRole("log").getAttribute("aria-busy")).toBe("false"));
  });

  it("shows the generic failure when the answer is aborted, without the reason", async () => {
    const { fake } = renderChat();
    send("Write a script");
    await waitFor(() => expect(fake.sent).toHaveLength(1));

    await act(async () => {
      fake.push(...textAnswer("t1", "Partial"), { type: "abort", reason: "provider stalled 120s" });
      fake.close();
    });

    expect(await screen.findByText("The agent could not answer. Please try again.")).toBeTruthy();
    expect(screen.getByText("Write a script")).toBeTruthy();
    expect(screen.queryByText(/stalled/)).toBeNull();
    await waitFor(() =>
      expect((screen.getByRole("button", { name: "Send" }) as HTMLButtonElement).disabled).toBe(
        false,
      ),
    );
  });
});
