import { buildServer } from "./app";
import { ConfigError, loadConfig, type Config } from "./config";

// Bind to loopback only. Exposing the API on the network is a deployment decision.
const HOST = "localhost";

function readConfig(): Config {
  try {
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
