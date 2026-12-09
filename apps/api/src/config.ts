const DEFAULT_PORT = 3001;
const MIN_PORT = 1;
const MAX_PORT = 65535;

export interface Config {
  port: number;
}

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

function parsePort(raw: string | undefined): number {
  if (raw === undefined) {
    return DEFAULT_PORT;
  }

  const port = /^\d+$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isInteger(port) || port < MIN_PORT || port > MAX_PORT) {
    throw new ConfigError(
      `PORT must be an integer between ${MIN_PORT} and ${MAX_PORT}, received "${raw}"`,
    );
  }

  return port;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  return { port: parsePort(env.PORT) };
}
