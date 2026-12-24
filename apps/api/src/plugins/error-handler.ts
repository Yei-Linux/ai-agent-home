import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { ZodError } from "zod";

import { AppError } from "../shared/errors";
import { errorNameOf } from "../shared/errors.helpers";
import {
  BAD_REQUEST_STATUS,
  INTERNAL_ERROR,
  INVALID_REQUEST_MESSAGE,
  REQUEST_FAILED_LOG,
  REQUEST_REJECTED,
  SERVER_ERROR_STATUS,
  STATUS_BY_KIND,
  VALIDATION_FAILED,
} from "./error-handler.constants";
import { clientErrorStatus } from "./error-handler.helpers";

function sendError(reply: FastifyReply, status: number, code: string, message: string) {
  return reply.status(status).send({ error: { code, message } });
}

function sendInvalid(reply: FastifyReply, status: number): FastifyReply {
  const code = status === BAD_REQUEST_STATUS ? VALIDATION_FAILED : REQUEST_REJECTED;
  return sendError(reply, status, code, INVALID_REQUEST_MESSAGE);
}

function sendUnexpected(request: FastifyRequest, reply: FastifyReply, error: unknown) {
  request.log.error({ errorName: errorNameOf(error) }, REQUEST_FAILED_LOG);
  return sendError(reply, SERVER_ERROR_STATUS, INTERNAL_ERROR.code, INTERNAL_ERROR.message);
}

function handleError(error: unknown, request: FastifyRequest, reply: FastifyReply) {
  if (error instanceof AppError) {
    return sendError(reply, STATUS_BY_KIND[error.kind], error.code, error.message);
  }
  if (error instanceof ZodError) {
    return sendInvalid(reply, BAD_REQUEST_STATUS);
  }
  const clientStatus = clientErrorStatus(error);
  if (clientStatus !== undefined) {
    return sendInvalid(reply, clientStatus);
  }
  return sendUnexpected(request, reply, error);
}

export function registerErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler(handleError);
}
