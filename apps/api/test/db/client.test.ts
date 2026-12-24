import { Pool } from "pg";
import { describe, expect, it, vi } from "vitest";

import { logPoolErrors } from "../../src/db/client";

const ADDRESS = "postgres://agent_house:fake-password@localhost:5432/agent_house";

function brokenConnectionError(): Error {
  const error = new Error(`terminating connection to ${ADDRESS}`);
  error.name = "DatabaseError";
  return error;
}

describe("logPoolErrors", () => {
  it("keeps the process alive when an idle connection breaks, and logs only the error name", () => {
    const pool = new Pool({ connectionString: ADDRESS });
    const log = { error: vi.fn() };
    logPoolErrors(pool, log);

    expect(() => pool.emit("error", brokenConnectionError())).not.toThrow();

    expect(log.error).toHaveBeenCalledTimes(1);
    expect(log.error).toHaveBeenCalledWith({ errorName: "DatabaseError" }, expect.any(String));
    expect(JSON.stringify(log.error.mock.calls)).not.toContain("fake-password");
    void pool.end();
  });

  it("is needed: a pool without a listener throws on an error event", () => {
    const pool = new Pool({ connectionString: ADDRESS });

    expect(() => pool.emit("error", brokenConnectionError())).toThrow();
    void pool.end();
  });
});
