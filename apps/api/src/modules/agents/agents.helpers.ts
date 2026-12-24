import type { z } from "zod";

import { FILE_LEVEL_PATH, ISSUE_SEPARATOR } from "./agents.constants";
import type { AgentDefinition } from "./agents.types";

export function describeZodError(error: z.ZodError): string {
  return error.issues
    .map((issue) => `${issue.path.join(".") || FILE_LEVEL_PATH}: ${issue.message}`)
    .join(ISSUE_SEPARATOR);
}

export function unreadableFileMessage(fileName: string): string {
  return `${fileName}: cannot read the file`;
}

export function invalidJsonMessage(fileName: string): string {
  return `${fileName}: the file is not valid JSON`;
}

export function keyMismatchMessage(fileName: string, key: string): string {
  return `${fileName}: key "${key}" must match the file name`;
}

export function emptyInstructionsMessage(fileName: string): string {
  return `${fileName}: the instructions are empty`;
}

export function duplicateMessage(field: "key" | "position", value: string | number): string {
  return `two agents share the ${field} "${value}"`;
}

export function byPosition(a: AgentDefinition, b: AgentDefinition): number {
  return a.position - b.position;
}
