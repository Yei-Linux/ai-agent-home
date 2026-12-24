import { inspect } from "node:util";

import { describe, expect, it } from "vitest";

import { Secret } from "../../src/shared/secret";

const VALUE = "fake-secret-value-for-tests";

describe("Secret", () => {
  it("returns the value only through reveal()", () => {
    expect(new Secret(VALUE).reveal()).toBe(VALUE);
  });

  it("never shows the value in JSON, even inside a larger object", () => {
    const secret = new Secret(VALUE);

    expect(JSON.stringify(secret)).not.toContain(VALUE);
    expect(JSON.stringify({ nested: { secret } })).toBe('{"nested":{"secret":"[redacted]"}}');
  });

  it("never shows the value in a template string or a string conversion", () => {
    const secret = new Secret(VALUE);

    expect(`${secret}`).toBe("[redacted]");
    expect(String(secret)).toBe("[redacted]");
  });

  it("never shows the value in util.inspect, even inside a larger object", () => {
    const secret = new Secret(VALUE);

    expect(inspect(secret)).toBe("[redacted]");
    expect(inspect({ secret }, { depth: 5 })).not.toContain(VALUE);
  });

  it("does not expose the value as an enumerable property", () => {
    expect(Object.keys(new Secret(VALUE))).toEqual([]);
    expect(Object.values(new Secret(VALUE))).toEqual([]);
  });
});
