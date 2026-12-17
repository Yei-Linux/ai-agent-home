const DEFAULT_WEB_PORT = 3000;
const MIN_PORT = 1;
const MAX_PORT = 65535;

export class WebPortError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WebPortError";
  }
}

/**
 * Reads the web app's port from `WEB_PORT`. It ignores `PORT` on purpose: Next.js reads `PORT` by itself,
 * and a `PORT` set for another app must not move the web app.
 */
export function resolveWebPort(env: Readonly<Record<string, string | undefined>>): number {
  const raw = env.WEB_PORT;
  if (raw === undefined) {
    return DEFAULT_WEB_PORT;
  }

  const port = /^\d+$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isInteger(port) || port < MIN_PORT || port > MAX_PORT) {
    throw new WebPortError(
      `WEB_PORT must be an integer between ${MIN_PORT} and ${MAX_PORT}, received "${raw}"`,
    );
  }

  return port;
}
