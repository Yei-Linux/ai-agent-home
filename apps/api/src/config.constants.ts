export const DEFAULT_PORT = 3001;
export const MIN_PORT = 1;
export const MAX_PORT = 65535;

export const DATABASE_PROTOCOLS = new Set(["postgres:", "postgresql:"]);

export const PORT_VARIABLE = "PORT";
export const DATABASE_URL_VARIABLE = "DATABASE_URL";
export const ANTHROPIC_API_KEY_VARIABLE = "ANTHROPIC_API_KEY";

export const INVALID_CONFIGURATION_PREFIX = "Invalid configuration";
export const INVALID_DATABASE_URL_MESSAGE = `${DATABASE_URL_VARIABLE} is invalid: it must be a postgres or postgresql address`;
export const CONFIG_ERROR_EXIT_CODE = 1;
