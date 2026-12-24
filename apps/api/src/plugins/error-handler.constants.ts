import type { ErrorKind } from "../shared/errors";

export const STATUS_BY_KIND: Record<ErrorKind, number> = {
  invalid: 400,
  not_found: 404,
  conflict: 409,
};

export const BAD_REQUEST_STATUS = 400;
export const SERVER_ERROR_STATUS = 500;
export const CLIENT_ERROR_MIN_STATUS = 400;
export const CLIENT_ERROR_MAX_STATUS = 499;

export const FASTIFY_CODE_PREFIX = "FST_";

export const VALIDATION_FAILED = "VALIDATION_FAILED";
export const REQUEST_REJECTED = "REQUEST_REJECTED";
export const INVALID_REQUEST_MESSAGE = "The request is not valid";

export const INTERNAL_ERROR = { code: "INTERNAL_ERROR", message: "Something went wrong" } as const;

export const REQUEST_FAILED_LOG = "request failed";
