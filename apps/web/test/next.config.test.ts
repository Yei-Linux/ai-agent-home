import { describe, expect, it } from "vitest";

import { apiRewrites } from "../next.config";

describe("apiRewrites", () => {
  it("forwards /api to the default API address", () => {
    expect(apiRewrites({})).toEqual([
      { source: "/api/:path*", destination: "http://localhost:3001/api/:path*" },
    ]);
  });

  it("forwards /api to the address of API_URL", () => {
    expect(apiRewrites({ API_URL: "http://localhost:4001" })).toEqual([
      { source: "/api/:path*", destination: "http://localhost:4001/api/:path*" },
    ]);
  });
});
