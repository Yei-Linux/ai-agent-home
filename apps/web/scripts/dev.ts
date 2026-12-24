import { spawn, type ChildProcess } from "node:child_process";
import { fileURLToPath } from "node:url";

import { ApiUrlError, resolveApiUrl } from "./api-url";
import { WebPortError, resolveWebPort } from "./web-port";

const ENV_FILE = fileURLToPath(new URL("../.env.local", import.meta.url));
const FORWARDED_SIGNALS = ["SIGINT", "SIGTERM"] as const;

function isMissingFileError(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

function loadSettingsFileIfPresent(path: string): void {
  try {
    process.loadEnvFile(path);
  } catch (error) {
    if (!isMissingFileError(error)) {
      throw error;
    }
  }
}

function exitOnInvalidConfiguration(error: unknown): never {
  if (error instanceof WebPortError || error instanceof ApiUrlError) {
    console.error(`Invalid configuration: ${error.message}`);
    process.exit(1);
  }
  throw error;
}

function readPort(): number {
  try {
    loadSettingsFileIfPresent(ENV_FILE);
    resolveApiUrl(process.env);
    return resolveWebPort(process.env);
  } catch (error) {
    return exitOnInvalidConfiguration(error);
  }
}

function forwardSignals(child: ChildProcess): void {
  for (const signal of FORWARDED_SIGNALS) {
    process.on(signal, () => child.kill(signal));
  }
}

function exitWhenDone(child: ChildProcess): void {
  child.on("error", (error) => {
    console.error(`Could not start Next.js: ${error.message}`);
    process.exit(1);
  });
  child.on("exit", (code) => process.exit(code ?? 0));
}

const child = spawn("next", ["dev", "-p", String(readPort())], { stdio: "inherit" });
forwardSignals(child);
exitWhenDone(child);
