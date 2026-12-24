import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import HomePage from "../../app/page";

afterEach(cleanup);

describe("home page", () => {
  it("contains a link to /room", () => {
    render(<HomePage />);

    expect(screen.getByRole("link", { name: "Go to the Room" }).getAttribute("href")).toBe("/room");
  });

  it("renders without calling the API, so it works when the API is stopped", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    render(<HomePage />);

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Hello World");
    expect(screen.getByRole("link").getAttribute("href")).toBe("/room");
    fetchSpy.mockRestore();
  });
});
