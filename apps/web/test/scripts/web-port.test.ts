import { describe, expect, it } from "vitest";

import { WebPortError, resolveWebPort } from "../../scripts/web-port";

describe("resolveWebPort", () => {
  it("uses port 3000 when WEB_PORT is not set", () => {
    expect(resolveWebPort({})).toBe(3000);
  });

  it("uses the port given by WEB_PORT", () => {
    expect(resolveWebPort({ WEB_PORT: "4000" })).toBe(4000);
  });

  it("ignores PORT, so a port set for another app does not move the web app", () => {
    expect(resolveWebPort({ PORT: "5555" })).toBe(3000);
    expect(resolveWebPort({ PORT: "5555", WEB_PORT: "4000" })).toBe(4000);
  });

  it.each(["abc", "", "0", "65536", "-1", "3000.5", " 3000"])(
    "rejects WEB_PORT=%j and names WEB_PORT in the error",
    (value) => {
      expect(() => resolveWebPort({ WEB_PORT: value })).toThrow(WebPortError);
      expect(() => resolveWebPort({ WEB_PORT: value })).toThrow(/WEB_PORT/);
    },
  );
});
