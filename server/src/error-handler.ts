import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';

import { AliasTakenError } from './urls/create-url.ts';
import { UrlExpiredError, UrlNotFoundError } from './urls/get-url.ts';

const ERROR_CODES = {
  ALIAS_TAKEN: 'ALIAS_TAKEN',
  URL_NOT_FOUND: 'URL_NOT_FOUND',
  URL_EXPIRED: 'URL_EXPIRED',
  INVALID_REQUEST: 'INVALID_REQUEST',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export function handleError(
  error: FastifyError | AliasTakenError | UrlNotFoundError | UrlExpiredError,
  request: FastifyRequest,
  reply: FastifyReply,
): FastifyReply {
  if (error instanceof AliasTakenError) {
    return reply.code(409).send({ error: ERROR_CODES.ALIAS_TAKEN, message: error.message });
  }
  if (error instanceof UrlNotFoundError) {
    return reply.code(404).send({ error: ERROR_CODES.URL_NOT_FOUND, message: error.message });
  }
  if (error instanceof UrlExpiredError) {
    return reply.code(410).send({ error: ERROR_CODES.URL_EXPIRED, message: error.message });
  }
  // Failed validation, and Fastify's own errors such as malformed JSON.
  if (error.statusCode !== undefined && error.statusCode < 500) {
    return reply
      .code(error.statusCode)
      .send({ error: ERROR_CODES.INVALID_REQUEST, message: error.message });
  }

  request.log.error(error);
  return reply
    .code(500)
    .send({ error: ERROR_CODES.INTERNAL_ERROR, message: 'Something went wrong' });
}
