import type { FastifyRequest } from "fastify";

import { LOCAL_USER_ID } from "./current-user.constants";

export function getCurrentUserId(_request: FastifyRequest): string {
  return LOCAL_USER_ID;
}
