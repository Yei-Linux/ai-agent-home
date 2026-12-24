import { DATABASE_PROTOCOLS, MAX_PORT, MIN_PORT, PORT_VARIABLE } from "./config.constants";

export function requiredMessage(name: string): string {
  return `${name} is required`;
}

export function invalidPortMessage(raw: string): string {
  return `${PORT_VARIABLE} must be an integer between ${MIN_PORT} and ${MAX_PORT}, received "${raw}"`;
}

export function isPostgresUrl(value: string): boolean {
  try {
    return DATABASE_PROTOCOLS.has(new URL(value).protocol);
  } catch {
    return false;
  }
}

export function parseDigits(raw: string): number {
  return /^\d+$/.test(raw) ? Number(raw) : NaN;
}
