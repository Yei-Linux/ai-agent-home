import {
  ANTHROPIC_API_KEY_VARIABLE,
  CONFIG_ERROR_EXIT_CODE,
  DATABASE_URL_VARIABLE,
  DEFAULT_PORT,
  INVALID_CONFIGURATION_PREFIX,
  INVALID_DATABASE_URL_MESSAGE,
  MAX_PORT,
  MIN_PORT,
} from "./config.constants";
import { invalidPortMessage, isPostgresUrl, parseDigits, requiredMessage } from "./config.helpers";
import { Secret } from "./shared/secret";

export interface Config {
  port: number;
  databaseUrl: Secret;
  anthropicApiKey: Secret;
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

  const port = parseDigits(raw);
  if (!Number.isInteger(port) || port < MIN_PORT || port > MAX_PORT) {
    throw new ConfigError(invalidPortMessage(raw));
  }

  return port;
}

function requireNonBlank(name: string, raw: string | undefined): string {
  const value = raw?.trim();
  if (!value) {
    throw new ConfigError(requiredMessage(name));
  }
  return value;
}

function parseDatabaseUrl(raw: string | undefined): Secret {
  const value = requireNonBlank(DATABASE_URL_VARIABLE, raw);
  if (!isPostgresUrl(value)) {
    throw new ConfigError(INVALID_DATABASE_URL_MESSAGE);
  }
  return new Secret(value);
}

export function loadDatabaseUrl(env: NodeJS.ProcessEnv = process.env): Secret {
  return parseDatabaseUrl(env.DATABASE_URL);
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  return {
    port: parsePort(env.PORT),
    databaseUrl: parseDatabaseUrl(env.DATABASE_URL),
    anthropicApiKey: new Secret(requireNonBlank(ANTHROPIC_API_KEY_VARIABLE, env.ANTHROPIC_API_KEY)),
  };
}

export function exitOnConfigError(error: unknown): never {
  if (error instanceof ConfigError) {
    console.error(`${INVALID_CONFIGURATION_PREFIX}: ${error.message}`);
    process.exit(CONFIG_ERROR_EXIT_CODE);
  }
  throw error;
}
