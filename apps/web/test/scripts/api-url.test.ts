import { describe, expect, it } from "vitest";

import { ApiUrlError, resolveApiUrl } from "../../scripts/api-url";

describe("resolveApiUrl", () => {
  it("uses http://localhost:3001 when API_URL is not set", () => {
    expect(resolveApiUrl({})).toBe("http://localhost:3001");
  });

  it("uses the address given by API_URL", () => {
    expect(resolveApiUrl({ API_URL: "http://localhost:4001" })).toBe("http://localhost:4001");
    expect(resolveApiUrl({ API_URL: "https://api.example.com" })).toBe("https://api.example.com");
  });

  it("removes trailing slashes so the forward never has a double slash", () => {
    expect(resolveApiUrl({ API_URL: "http://localhost:4001//" })).toBe("http://localhost:4001");
  });

  it.each(["ftp://x", "", "not a url"])(
    "rejects API_URL=%j and names API_URL in the error",
    (value) => {
      expect(() => resolveApiUrl({ API_URL: value })).toThrow(ApiUrlError);
      expect(() => resolveApiUrl({ API_URL: value })).toThrow(/API_URL/);
    },
  );

  it("does not repeat the rejected value in the error", () => {
    expect(() => resolveApiUrl({ API_URL: "ftp://user:secret-pass@host" })).not.toThrow(
      /secret-pass/,
    );
  });
});
