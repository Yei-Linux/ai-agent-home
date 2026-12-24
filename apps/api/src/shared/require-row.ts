import { MissingRowError } from "./errors";

export function requireRow<T>(rows: T[]): T {
  const [row] = rows;
  if (row === undefined) {
    throw new MissingRowError();
  }
  return row;
}
