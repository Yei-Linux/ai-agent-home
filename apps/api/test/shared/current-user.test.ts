import Fastify from "fastify";
import { describe, expect, it } from "vitest";

import { getCurrentUserId } from "../../src/shared/current-user";
import { LOCAL_USER_ID } from "../../src/shared/current-user.constants";

describe("getCurrentUserId", () => {
  it("ignores a header and a body field that name another user", async () => {
    const app = Fastify();
    app.post("/who", async (request) => ({ userId: getCurrentUserId(request) }));
    const otherUser = "11111111-1111-4111-8111-111111111111";

    const response = await app.inject({
      method: "POST",
      url: "/who",
      headers: { "x-user-id": otherUser, authorization: `Bearer ${otherUser}` },
      payload: { userId: otherUser, ownerId: otherUser },
    });

    expect(response.json()).toEqual({ userId: LOCAL_USER_ID });
    await app.close();
  });
});
