import { UNKNOWN_ERROR_NAME } from "./errors.constants";

export function errorNameOf(error: unknown): string {
  return error instanceof Error ? error.name : UNKNOWN_ERROR_NAME;
}
