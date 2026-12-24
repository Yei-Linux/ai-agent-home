import { fileURLToPath } from "node:url";

import { exitOnConfigError, loadDatabaseUrl } from "../config";
import { API_ENV_FILE } from "../env-file.constants";
import { loadEnvFileIfPresent } from "../env-file";
import type { Secret } from "../shared/secret";

export function readDatabaseUrlForScript(): Secret {
  try {
    loadEnvFileIfPresent(API_ENV_FILE);
    return loadDatabaseUrl();
  } catch (error) {
    return exitOnConfigError(error);
  }
}

export function isEntryPoint(moduleUrl: string): boolean {
  return process.argv[1] !== undefined && fileURLToPath(moduleUrl) === process.argv[1];
}
