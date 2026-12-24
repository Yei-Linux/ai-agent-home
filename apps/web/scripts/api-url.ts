const DEFAULT_API_URL = "http://localhost:3001";
const ALLOWED_PROTOCOLS = new Set(["http:", "https:"]);

export class ApiUrlError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ApiUrlError";
  }
}

export function resolveApiUrl(env: Readonly<Record<string, string | undefined>>): string {
  const raw = env.API_URL;
  if (raw === undefined) {
    return DEFAULT_API_URL;
  }

  const url = parseUrl(raw);
  if (url === undefined || !ALLOWED_PROTOCOLS.has(url.protocol)) {
    throw new ApiUrlError(
      "API_URL must be an http or https address, for example http://localhost:3001",
    );
  }

  return raw.replace(/\/+$/, "");
}

function parseUrl(value: string): URL | undefined {
  try {
    return new URL(value);
  } catch {
    return undefined;
  }
}
