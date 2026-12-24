import { writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { ConfigError, loadConfig, loadDatabaseUrl } from "../src/config";
import { loadEnvFileIfPresent } from "../src/env-file";

const FAKE_KEY = "fake-model-key-for-tests";
const FAKE_URL = "postgres://user:fake-password@localhost:5432/db";
const VALID_ENV = { DATABASE_URL: FAKE_URL, ANTHROPIC_API_KEY: FAKE_KEY };

function errorOf(action: () => unknown): ConfigError {
  try {
    action();
  } catch (error) {
    if (error instanceof ConfigError) {
      return error;
    }
    throw error;
  }
  throw new Error("Expected a ConfigError");
}

describe("loadConfig port", () => {
  it("uses port 3001 when PORT is not set", () => {
    expect(loadConfig(VALID_ENV).port).toBe(3001);
  });

  it("uses the port given by PORT", () => {
    expect(loadConfig({ ...VALID_ENV, PORT: "4010" }).port).toBe(4010);
  });

  it.each(["abc", "", "0", "65536", "-1", "3001.5", " 3001"])(
    "rejects PORT=%j and names PORT in the error",
    (value) => {
      expect(() => loadConfig({ ...VALID_ENV, PORT: value })).toThrow(ConfigError);
      expect(() => loadConfig({ ...VALID_ENV, PORT: value })).toThrow(/PORT/);
    },
  );
});

describe("loadConfig model key", () => {
  it("keeps the key and the address as secrets", () => {
    const config = loadConfig({ ...VALID_ENV, ANTHROPIC_API_KEY: `  ${FAKE_KEY}  ` });

    expect(config.anthropicApiKey.reveal()).toBe(FAKE_KEY);
    expect(config.databaseUrl.reveal()).toBe(FAKE_URL);
    expect(JSON.stringify(config)).not.toContain(FAKE_KEY);
    expect(JSON.stringify(config)).not.toContain("fake-password");
  });

  it("requires ANTHROPIC_API_KEY when it is missing", () => {
    expect(errorOf(() => loadConfig({ DATABASE_URL: FAKE_URL })).message).toBe(
      "ANTHROPIC_API_KEY is required",
    );
  });

  it.each(["", "   "])("requires ANTHROPIC_API_KEY when it is blank (%j)", (value) => {
    expect(errorOf(() => loadConfig({ ...VALID_ENV, ANTHROPIC_API_KEY: value })).message).toBe(
      "ANTHROPIC_API_KEY is required",
    );
  });

  it("never puts the key in the error of another setting", () => {
    const failures = [
      () => loadConfig({ ...VALID_ENV, PORT: "abc" }),
      () => loadConfig({ ...VALID_ENV, DATABASE_URL: "nope" }),
      () => loadConfig({ ANTHROPIC_API_KEY: FAKE_KEY }),
    ];

    for (const failure of failures) {
      expect(errorOf(failure).message).not.toContain(FAKE_KEY);
    }
  });
});

describe("loadConfig database address", () => {
  it("requires DATABASE_URL when it is missing", () => {
    expect(errorOf(() => loadConfig({ ANTHROPIC_API_KEY: FAKE_KEY })).message).toBe(
      "DATABASE_URL is required",
    );
  });

  it.each(["", "   "])("requires DATABASE_URL when it is blank (%j)", (value) => {
    expect(errorOf(() => loadConfig({ ...VALID_ENV, DATABASE_URL: value })).message).toMatch(
      /DATABASE_URL is required/,
    );
  });

  it.each([
    "not a url",
    "http://user:fake-password@localhost/db",
    "mysql://user:fake-password@h/db",
  ])("rejects an address that is not PostgreSQL without showing it (%j)", (value) => {
    const error = errorOf(() => loadConfig({ ...VALID_ENV, DATABASE_URL: value }));

    expect(error.message).toMatch(/DATABASE_URL is invalid/);
    expect(error.message).not.toContain(value);
    expect(error.message).not.toContain("fake-password");
  });

  it.each(["postgres://u:p@localhost/db", "postgresql://u:p@localhost/db"])(
    "accepts %s",
    (value) => {
      expect(loadConfig({ ...VALID_ENV, DATABASE_URL: value }).databaseUrl.reveal()).toBe(value);
    },
  );
});

describe("loadDatabaseUrl", () => {
  it("needs only the database address, not the model key", () => {
    expect(loadDatabaseUrl({ DATABASE_URL: FAKE_URL }).reveal()).toBe(FAKE_URL);
  });

  it("applies the same validation as loadConfig", () => {
    expect(() => loadDatabaseUrl({})).toThrow(/DATABASE_URL is required/);
    expect(() => loadDatabaseUrl({ DATABASE_URL: "nope" })).toThrow(/DATABASE_URL is invalid/);
  });
});

describe("a value from the shell against apps/api/.env", () => {
  let directory: string | undefined;
  const original = process.env.ANTHROPIC_API_KEY;

  afterEach(() => {
    if (directory) {
      rmSync(directory, { recursive: true, force: true });
      directory = undefined;
    }
    if (original === undefined) {
      delete process.env.ANTHROPIC_API_KEY;
    } else {
      process.env.ANTHROPIC_API_KEY = original;
    }
  });

  it("uses the key from the shell when the file sets another one", () => {
    directory = mkdtempSync(join(tmpdir(), "config-test-"));
    const file = join(directory, ".env");
    writeFileSync(file, "ANTHROPIC_API_KEY=fake-key-from-file\n");
    process.env.ANTHROPIC_API_KEY = "fake-key-from-shell";

    loadEnvFileIfPresent(file);
    const config = loadConfig({ ...process.env, DATABASE_URL: FAKE_URL });

    expect(config.anthropicApiKey.reveal()).toBe("fake-key-from-shell");
  });

  it("uses the key from the file when the shell has none", () => {
    directory = mkdtempSync(join(tmpdir(), "config-test-"));
    const file = join(directory, ".env");
    writeFileSync(file, "ANTHROPIC_API_KEY=fake-key-from-file\n");
    delete process.env.ANTHROPIC_API_KEY;

    loadEnvFileIfPresent(file);
    const config = loadConfig({ ...process.env, DATABASE_URL: FAKE_URL });

    expect(config.anthropicApiKey.reveal()).toBe("fake-key-from-file");
  });
});
