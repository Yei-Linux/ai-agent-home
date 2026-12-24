import { readdir, readFile } from "node:fs/promises";
import { basename, join } from "node:path";

import type { z } from "zod";

import {
  FILE_ENCODING,
  INSTRUCTIONS_EXTENSION,
  JSON_EXTENSION,
  ROOM_FILE,
  UNREADABLE_FOLDER_MESSAGE,
} from "./agents.constants";
import {
  byPosition,
  describeZodError,
  duplicateMessage,
  emptyInstructionsMessage,
  invalidJsonMessage,
  keyMismatchMessage,
  unreadableFileMessage,
} from "./agents.helpers";
import { agentFileSchema, roomFileSchema } from "./agents.schemas";
import type { AgentDefinition, RoomDefinition } from "./agents.types";

export class DefinitionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DefinitionError";
  }
}

async function readText(folder: string, fileName: string): Promise<string> {
  try {
    return await readFile(join(folder, fileName), FILE_ENCODING);
  } catch {
    throw new DefinitionError(unreadableFileMessage(fileName));
  }
}

function parseJson(fileName: string, text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new DefinitionError(invalidJsonMessage(fileName));
  }
}

async function readJson<T>(folder: string, fileName: string, schema: z.ZodType<T>): Promise<T> {
  const raw = parseJson(fileName, await readText(folder, fileName));
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new DefinitionError(`${fileName}: ${describeZodError(parsed.error)}`);
  }
  return parsed.data;
}

async function readInstructions(folder: string, key: string): Promise<string> {
  const fileName = `${key}${INSTRUCTIONS_EXTENSION}`;
  const instructions = (await readText(folder, fileName)).trim();
  if (instructions === "") {
    throw new DefinitionError(emptyInstructionsMessage(fileName));
  }
  return instructions;
}

async function readAgent(folder: string, jsonFile: string): Promise<AgentDefinition> {
  const { key, ...fields } = await readJson(folder, jsonFile, agentFileSchema);
  if (key !== basename(jsonFile, JSON_EXTENSION)) {
    throw new DefinitionError(keyMismatchMessage(jsonFile, key));
  }
  return { key, ...fields, instructions: await readInstructions(folder, key) };
}

function assertUnique(agents: AgentDefinition[], field: "key" | "position"): void {
  const seen = new Set<string | number>();
  for (const agent of agents) {
    if (seen.has(agent[field])) {
      throw new DefinitionError(duplicateMessage(field, agent[field]));
    }
    seen.add(agent[field]);
  }
}

async function listAgentFiles(folder: string): Promise<string[]> {
  try {
    const fileNames = await readdir(folder);
    return fileNames.filter((name) => name.endsWith(JSON_EXTENSION) && name !== ROOM_FILE);
  } catch {
    throw new DefinitionError(UNREADABLE_FOLDER_MESSAGE);
  }
}

export async function loadRoomDefinition(folder: string): Promise<RoomDefinition> {
  const agentFiles = await listAgentFiles(folder);
  const room = await readJson(folder, ROOM_FILE, roomFileSchema);
  const agents = await Promise.all(agentFiles.map((file) => readAgent(folder, file)));

  assertUnique(agents, "key");
  assertUnique(agents, "position");

  return { ...room, agents: agents.sort(byPosition) };
}
