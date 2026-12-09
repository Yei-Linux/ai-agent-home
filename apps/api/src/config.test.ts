import { describe, expect, it } from "vitest";

import { ConfigError, loadConfig } from "./config";

describe("loadConfig", () => {
  it("uses port 3001 when PORT is not set", () => {
    expect(loadConfig({}).port).toBe(3001);
  });

  it("uses the port given by PORT", () => {
    expect(loadConfig({ PORT: "4010" }).port).toBe(4010);
  });

  it.each(["abc", "", "0", "65536", "-1", "3001.5", " 3001"])(
    "rejects PORT=%j and names PORT in the error",
    (value) => {
      expect(() => loadConfig({ PORT: value })).toThrow(ConfigError);
      expect(() => loadConfig({ PORT: value })).toThrow(/PORT/);
    },
  );
});
