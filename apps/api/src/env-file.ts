import { MISSING_FILE_CODE } from "./env-file.constants";

function isMissingFile(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === MISSING_FILE_CODE;
}

export function loadEnvFileIfPresent(path: string): void {
  try {
    process.loadEnvFile(path);
  } catch (error) {
    if (isMissingFile(error)) {
      return;
    }
    throw error;
  }
}
