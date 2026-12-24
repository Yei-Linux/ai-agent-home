import { afterEach, beforeEach, describe, expect, it } from "vitest";

import type { Database } from "../../../src/db/client";
import { createTestDatabase, type TestDatabase } from "../../support/test-database";
import { insertRoom, OTHER_OWNER_ID, OWNER_ID } from "../../support/fixtures";
import { PostgresRoomRepository } from "../../../src/modules/rooms/rooms.repository";

describe("room repository", () => {
  let testDatabase: TestDatabase;
  let db: Database;

  beforeEach(async () => {
    testDatabase = await createTestDatabase();
    db = testDatabase.db;
  });

  afterEach(async () => {
    await testDatabase.close();
  });

  it("lists only the Rooms of the owner, with only the mapped fields", async () => {
    const own = await insertRoom(db, { key: "own", name: "Mine" });
    await insertRoom(db, { key: "foreign", ownerId: OTHER_OWNER_ID });

    const listed = await new PostgresRoomRepository(db).listByOwner(OWNER_ID);

    expect(listed).toEqual([{ id: own.id, ownerId: OWNER_ID, name: "Mine" }]);
  });

  it("finds a Room of the owner", async () => {
    const own = await insertRoom(db);

    expect(await new PostgresRoomRepository(db).findOwned(OWNER_ID, own.id)).toMatchObject({
      id: own.id,
    });
  });

  it("finds nothing for a Room of another owner and for a Room that does not exist", async () => {
    const foreign = await insertRoom(db, { ownerId: OTHER_OWNER_ID });
    const repository = new PostgresRoomRepository(db);

    expect(await repository.findOwned(OWNER_ID, foreign.id)).toBeNull();
    expect(await repository.findOwned(OWNER_ID, "33333333-3333-4333-8333-333333333333")).toBeNull();
  });
});
