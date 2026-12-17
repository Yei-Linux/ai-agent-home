function isMissingFile(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

/**
 * Loads a settings file into `process.env`. A missing file is fine, because the file is optional.
 * Variables that already exist, for example those set in the shell, are not overridden.
 */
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
