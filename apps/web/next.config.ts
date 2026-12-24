import type { NextConfig } from "next";

import { resolveApiUrl } from "./scripts/api-url";

type Rewrite = { source: string; destination: string };

export function apiRewrites(env: Readonly<Record<string, string | undefined>>): Rewrite[] {
  return [{ source: "/api/:path*", destination: `${resolveApiUrl(env)}/api/:path*` }];
}

const nextConfig: NextConfig = {
  rewrites: async () => apiRewrites(process.env),
};

export default nextConfig;
