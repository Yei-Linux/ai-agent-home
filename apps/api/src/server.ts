import type { FastifyBaseLogger, FastifyInstance } from "fastify";

import { buildServer, type AppServices } from "./app";
import { exitOnConfigError, loadConfig, type Config } from "./config";
import { createDatabase, type DatabaseConnection, type PoolLogger } from "./db/client";
import { loadEnvFileIfPresent } from "./env-file";
import { API_ENV_FILE } from "./env-file.constants";
import { AgentService, PostgresAgentRepository } from "./modules/agents";
import {
  AnthropicModelRegistry,
  ChatService,
  InMemoryConversationGuard,
  PostgresConversationRepository,
} from "./modules/chat";
import { PostgresRoomRepository, RoomService } from "./modules/rooms";
import { HOST, SHUTDOWN_SIGNALS, STARTUP_FAILURE_EXIT_CODE } from "./server.constants";

interface LateLogger extends PoolLogger {
  attach(log: FastifyBaseLogger): void;
}

function readConfig(): Config {
  try {
    loadEnvFileIfPresent(API_ENV_FILE);
    return loadConfig();
  } catch (error) {
    return exitOnConfigError(error);
  }
}

function createLateLogger(): LateLogger {
  let target: FastifyBaseLogger | undefined;
  return {
    attach: (log) => {
      target = log;
    },
    error: (fields, message) =>
      target ? target.error(fields, message) : console.error(`${message}: ${fields.errorName}`),
  };
}

function createServices(config: Config, connection: DatabaseConnection): AppServices {
  const roomService = new RoomService({ repository: new PostgresRoomRepository(connection.db) });
  const agentService = new AgentService({
    repository: new PostgresAgentRepository(connection.db),
    rooms: roomService,
  });
  const chatService = new ChatService({
    agents: agentService,
    conversations: new PostgresConversationRepository(connection.db),
    models: new AnthropicModelRegistry(config.anthropicApiKey),
    guard: new InMemoryConversationGuard(),
  });
  return { roomService, agentService, chatService };
}

function registerShutdown(app: FastifyInstance, connection: DatabaseConnection): void {
  const shutdown = async (): Promise<void> => {
    await app.close();
    await connection.close();
    process.exit(0);
  };
  for (const signal of SHUTDOWN_SIGNALS) {
    process.once(signal, () => void shutdown());
  }
}

async function listen(app: FastifyInstance, connection: DatabaseConnection, port: number) {
  try {
    await app.listen({ port, host: HOST });
  } catch (error) {
    app.log.error(error);
    await connection.close();
    process.exit(STARTUP_FAILURE_EXIT_CODE);
  }
}

async function main(): Promise<void> {
  const config = readConfig();
  const logger = createLateLogger();
  const connection = createDatabase(config.databaseUrl, logger);
  const app = buildServer({ logger: true, services: createServices(config, connection) });

  logger.attach(app.log);
  registerShutdown(app, connection);
  await listen(app, connection, config.port);
}

void main();
