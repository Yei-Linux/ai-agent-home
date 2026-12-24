import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import RoomPage, { dynamic } from "../../../app/room/page";
import { ApiRequestError } from "../../../lib/api-errors";
import type { RoomReader } from "../../../lib/api-types";

const client = vi.hoisted(() => ({ current: undefined as unknown as RoomReader }));
vi.mock("../../../lib/api-client", () => ({
  getApiClient: () => client.current,
}));

afterEach(cleanup);

function fakeClient(overrides: Partial<RoomReader> = {}): RoomReader {
  return {
    listRooms: async () => [{ id: "room-1", name: "YouTube Room" }],
    listAgents: async () => [
      { id: "a1", name: "Researcher", role: "Topic researcher" },
      { id: "a2", name: "Writer", role: "Scriptwriter" },
      { id: "a3", name: "Planner", role: "Media planner" },
    ],
    listMessages: async (_roomId, agentId) =>
      agentId === "a2"
        ? [{ id: "m1", role: "user", parts: [{ type: "text", text: "Saved question" }] }]
        : [],
    ...overrides,
  };
}

async function renderPage() {
  render(await RoomPage());
}

describe("room page", () => {
  it("is rendered on every request, so a build never needs the API", () => {
    expect(dynamic).toBe("force-dynamic");
  });

  it("loads the saved conversation of each agent", async () => {
    client.current = fakeClient();

    await renderPage();

    expect(screen.getByText("Saved question")).toBeTruthy();
  });

  it("tells the user to run pnpm db:seed when there is no Room", async () => {
    client.current = fakeClient({ listRooms: async () => [] });

    await renderPage();

    expect(screen.getByText(/No Room found/)).toBeTruthy();
    expect(screen.getByText("pnpm db:seed")).toBeTruthy();
  });

  it("shows that the Room could not be loaded when the API answers an error", async () => {
    client.current = fakeClient({
      listRooms: async () => {
        throw new ApiRequestError("The API answered with status 500");
      },
    });

    await renderPage();

    expect(screen.getByRole("alert").textContent).toContain("The Room could not be loaded");
    expect(screen.queryByText(/status 500/)).toBeNull();
  });

  it("shows that the Room could not be loaded when a later read fails", async () => {
    client.current = fakeClient({
      listMessages: async () => {
        throw new ApiRequestError("The API could not be reached");
      },
    });

    await renderPage();

    expect(screen.getByRole("alert").textContent).toContain("The Room could not be loaded");
  });
});
