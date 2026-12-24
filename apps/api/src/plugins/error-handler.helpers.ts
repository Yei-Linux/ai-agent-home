import type { FastifyError } from "fastify";

import {
  CLIENT_ERROR_MAX_STATUS,
  CLIENT_ERROR_MIN_STATUS,
  FASTIFY_CODE_PREFIX,
} from "./error-handler.constants";

function hasFastifyCode(error: Partial<FastifyError>): boolean {
  return typeof error.code === "string" && error.code.startsWith(FASTIFY_CODE_PREFIX);
}

function isClientStatus(status: unknown): status is number {
  return (
    typeof status === "number" &&
    status >= CLIENT_ERROR_MIN_STATUS &&
    status <= CLIENT_ERROR_MAX_STATUS
  );
}

export function clientErrorStatus(error: unknown): number | undefined {
  if (typeof error !== "object" || error === null) {
    return undefined;
  }
  const candidate: Partial<FastifyError> = error;
  return hasFastifyCode(candidate) && isClientStatus(candidate.statusCode)
    ? candidate.statusCode
    : undefined;
}
