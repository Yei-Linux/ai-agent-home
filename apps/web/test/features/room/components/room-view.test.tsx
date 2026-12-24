import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { UIMessage } from "ai";
import { afterEach, describe, expect, it } from "vitest";

import {
  createControlledTransport,
  finishAnswer,
  textAnswer,
  type ControlledTransport,
} from "../../../support/fake-transport";
import { RoomView } from "../../../../features/room/components/room-view";

afterEach(cleanup);

const room = { id: "room-1", name: "YouTube Room" };
const agents = [
  { id: "a1", name: "Researcher", role: "Topic researcher" },
  { id: "a2", name: "Writer", role: "Scriptwriter" },
  { id: "a3", name: "Planner", role: "Media planner" },
];
const saved: Record<string, UIMessage[]> = {
  a1: [{ id: "m1", role: "user", parts: [{ type: "text", text: "Researcher question" }] }],
  a2: [{ id: "m2", role: "user", parts: [{ type: "text", text: "Writer question" }] }],
  a3: [],
};

function renderRoom() {
  const transports = new Map<string, ControlledTransport>(
    agents.map((agent) => [agent.id, createControlledTransport()]),
  );
  render(
    <RoomView
      room={room}
      agents={agents}
      initialMessages={saved}
      createTransport={(_roomId, agentId) => transports.get(agentId)!.transport}
    />,
  );
  return transports;
}
const chat = (name: string) =>
  document.querySelector<HTMLElement>(`section[aria-label="Chat with ${name}"]`)!;

function sendTo(name: string, text: string) {
  const region = chat(name);
  fireEvent.change(within(region).getByLabelText(`Message to ${name}`), {
    target: { value: text },
  });
  fireEvent.click(within(region).getByRole("button", { name: "Send" }));
}

describe("RoomView", () => {
  it("shows the Room name and its three agents as Ready", () => {
    renderRoom();

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("YouTube Room");
    for (const agent of agents) {
      const button = screen.getByRole("button", { name: new RegExp(agent.name) });
      expect(button.textContent).toContain(agent.role);
      expect(button.textContent).toContain("Ready");
    }
  });

  it("selects the first agent and shows its conversation", () => {
    renderRoom();

    expect(screen.getByRole("button", { name: /Researcher/ }).getAttribute("aria-current")).toBe(
      "true",
    );
    expect(screen.getByText("Researcher question")).toBeTruthy();
    expect(chat("Researcher").hidden).toBe(false);
    expect(chat("Writer").hidden).toBe(true);
  });

  it("shows the other agent's own conversation when it is selected", () => {
    renderRoom();

    fireEvent.click(screen.getByRole("button", { name: /Writer/ }));

    expect(screen.getByRole("button", { name: /Writer/ }).getAttribute("aria-current")).toBe(
      "true",
    );
    expect(chat("Writer").hidden).toBe(false);
    expect(within(chat("Writer")).getByText("Writer question")).toBeTruthy();
    expect(chat("Researcher").hidden).toBe(true);
    expect(within(chat("Writer")).queryByText("Researcher question")).toBeNull();
  });

  it("sets the status to Responding while a message is answered and keeps the other agent available", async () => {
    const transports = renderRoom();
    fireEvent.click(screen.getByRole("button", { name: /Writer/ }));

    sendTo("Writer", "Write a script");

    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Writer/ }).textContent).toContain("Responding"),
    );
    expect(
      (within(chat("Writer")).getByRole("button", { name: "Send" }) as HTMLButtonElement).disabled,
    ).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: /Planner/ }));

    expect(chat("Planner").hidden).toBe(false);
    expect(
      (within(chat("Planner")).getByRole("button", { name: "Send" }) as HTMLButtonElement).disabled,
    ).toBe(false);
    sendTo("Planner", "Plan the media");
    await waitFor(() => expect(transports.get("a3")?.sent).toHaveLength(1));
    const writer = transports.get("a2")!;
    await act(async () => writer.push(...textAnswer("t1", "Scene one")));
    fireEvent.click(screen.getByRole("button", { name: /Writer/ }));
    expect(await within(chat("Writer")).findByText("Scene one")).toBeTruthy();

    await act(async () => {
      writer.push(...finishAnswer("t1"));
      writer.close();
    });
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Writer/ }).textContent).toContain("Ready"),
    );
  });
});
