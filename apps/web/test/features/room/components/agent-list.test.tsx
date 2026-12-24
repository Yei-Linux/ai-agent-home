import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AgentList } from "../../../../features/room/components/agent-list";

afterEach(cleanup);

const agents = [
  { id: "a1", name: "Researcher", role: "Topic researcher" },
  { id: "a2", name: "Writer", role: "Scriptwriter" },
  { id: "a3", name: "Planner", role: "Media planner" },
];

function renderList(overrides: Partial<Parameters<typeof AgentList>[0]> = {}) {
  const onSelect = vi.fn();
  render(
    <AgentList
      agents={agents}
      statuses={{}}
      selectedAgentId="a1"
      onSelect={onSelect}
      {...overrides}
    />,
  );
  return onSelect;
}

describe("AgentList", () => {
  it("shows the name, the role and the status of every agent", () => {
    renderList({ statuses: { a2: "Responding" } });

    const writer = screen.getByRole("button", { name: /Writer/ });
    expect(writer.textContent).toContain("Scriptwriter");
    expect(writer.textContent).toContain("Responding");
    expect(screen.getByRole("button", { name: /Researcher/ }).textContent).toContain("Ready");
    expect(screen.getByRole("button", { name: /Planner/ }).textContent).toContain("Ready");
  });

  it("exposes the selected agent with aria-current and no other", () => {
    renderList({ selectedAgentId: "a2" });

    expect(screen.getByRole("button", { name: /Writer/ }).getAttribute("aria-current")).toBe(
      "true",
    );
    expect(screen.getByRole("button", { name: /Researcher/ }).hasAttribute("aria-current")).toBe(
      false,
    );
    expect(screen.getByRole("button", { name: /Planner/ }).hasAttribute("aria-current")).toBe(
      false,
    );
  });

  it("reports the agent the user selects", () => {
    const onSelect = renderList();

    fireEvent.click(screen.getByRole("button", { name: /Planner/ }));

    expect(onSelect).toHaveBeenCalledWith("a3");
  });

  it("uses real buttons that the keyboard can reach", () => {
    renderList();

    for (const button of screen.getAllByRole("button")) {
      expect(button.tagName).toBe("BUTTON");
      expect(button.tabIndex).toBeGreaterThanOrEqual(0);
      button.focus();
      expect(document.activeElement).toBe(button);
    }
  });
});
