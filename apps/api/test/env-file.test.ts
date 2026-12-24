import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { loadEnvFileIfPresent } from "../src/env-file";

const FROM_FILE = "ENV_FILE_TEST_FROM_FILE";
const IN_BOTH = "ENV_FILE_TEST_IN_BOTH";

describe("loadEnvFileIfPresent", () => {
  let directory: string;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), "env-file-test-"));
  });

  afterEach(() => {
    rmSync(directory, { recursive: true, force: true });
    delete process.env[FROM_FILE];
    delete process.env[IN_BOTH];
  });

  it("loads the values of the file", () => {
    const file = join(directory, ".env");
    writeFileSync(file, `${FROM_FILE}=4001\n`);

    loadEnvFileIfPresent(file);

    expect(process.env[FROM_FILE]).toBe("4001");
  });

  it("does not override a variable that already exists", () => {
    const file = join(directory, ".env");
    writeFileSync(file, `${IN_BOTH}=from-file\n`);
    process.env[IN_BOTH] = "from-shell";

    loadEnvFileIfPresent(file);

    expect(process.env[IN_BOTH]).toBe("from-shell");
  });

  it("does nothing when the file does not exist", () => {
    expect(() => loadEnvFileIfPresent(join(directory, "missing.env"))).not.toThrow();
  });

  it("does not hide an error other than a missing file", () => {
    const notAFile = join(directory, "folder");
    mkdirSync(notAFile);

    expect(() => loadEnvFileIfPresent(notAFile)).toThrow();
  });
});
