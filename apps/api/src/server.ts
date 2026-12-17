import { fileURLToPath } from "node:url";

import { buildServer } from "./app";
import { ConfigError, loadConfig, type Config } from "./config";
import { loadEnvFileIfPresent } from "./env-file";

// Bind to loopback only. Exposing the API on the network is a deployment decision.
const HOST = "localhost";

// The optional settings file of the API, found from this file so the working directory does not matter.
const ENV_FILE = fileURLToPath(new URL("../.env", import.meta.url));

function readConfig(): Config {
  try {
    loadEnvFileIfPresent(ENV_FILE);
    return loadConfig();
  } catch (error) {
    if (error instanceof ConfigError) {
      console.error(`Invalid configuration: ${error.message}`);
      process.exit(1);
    }
    throw error;
  }
}

async function main(): Promise<void> {
  const config = readConfig();
  const app = buildServer({ logger: true });

  try {
    await app.listen({ port: config.port, host: HOST });
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
}

void main();
