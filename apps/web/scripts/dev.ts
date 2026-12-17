import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

import { WebPortError, resolveWebPort } from "./web-port";

// The optional settings file of the web app, found from this file so the working directory does not matter.
const ENV_FILE = fileURLToPath(new URL("../.env.local", import.meta.url));

function loadSettingsFileIfPresent(path: string): void {
  try {
    // Values that already exist, for example those set in the shell, are not overridden.
    process.loadEnvFile(path);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return;
    }
    throw error;
  }
}

function readPort(): number {
  try {
    loadSettingsFileIfPresent(ENV_FILE);
    return resolveWebPort(process.env);
  } catch (error) {
    if (error instanceof WebPortError) {
      console.error(`Invalid configuration: ${error.message}`);
      process.exit(1);
    }
    throw error;
  }
}

// Next.js cannot read PORT from a .env file, because its server starts before env files load.
// The port is passed explicitly, and a flag wins over a PORT set in the shell.
// The arguments are an array and there is no shell, so a setting can never become part of a command.
const child = spawn("next", ["dev", "-p", String(readPort())], { stdio: "inherit" });

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => child.kill(signal));
}

child.on("error", (error) => {
  console.error(`Could not start Next.js: ${error.message}`);
  process.exit(1);
});

child.on("exit", (code) => {
  process.exit(code ?? 0);
});
