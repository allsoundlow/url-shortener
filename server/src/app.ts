import Fastify, {
  type FastifyError,
  type FastifyInstance,
  type FastifyReply,
  type FastifyRequest,
  type FastifyServerOptions,
} from 'fastify';

import type { Config } from './config.ts';
import type { Db } from './db.ts';
import { AliasTakenError, makeCreateUrl } from './urls/create-url.ts';
import { makeUrlRepository } from './urls/repository.ts';
import { urlRoutes } from './urls/routes.ts';
import { generateShortCode } from './urls/short-code.ts';
import { zodValidatorCompiler } from './zod-adapter.ts';

type AppDeps = {
  db: Db;
  config: Pick<Config, 'http' | 'shortCode'>;
  serverOptions: FastifyServerOptions;
};

export function buildApp({ db, config, serverOptions }: AppDeps): FastifyInstance {
  const app = Fastify(serverOptions);
  app.addHook('onClose', () => db.destroy());
  app.setValidatorCompiler(zodValidatorCompiler);
  app.setErrorHandler(handleError);

  app.get('/_health', async () => ({ status: 'ok' }));

  const urls = makeUrlRepository(db);

  app.register(urlRoutes, {
    createUrl: makeCreateUrl({
      urls,
      generateCode: (longUrl) => generateShortCode(longUrl, config.shortCode.length),
    }),
    baseUrl: config.http.baseUrl,
  });

  return app;
}

function handleError(
  error: FastifyError | AliasTakenError,
  request: FastifyRequest,
  reply: FastifyReply,
): FastifyReply {
  if (error instanceof AliasTakenError) {
    return reply.code(409).send({ error: 'ALIAS_TAKEN', message: error.message });
  }
  // Failed validation, and Fastify's own errors such as malformed JSON.
  if (error.statusCode !== undefined && error.statusCode < 500) {
    return reply.code(error.statusCode).send({ error: 'INVALID_REQUEST', message: error.message });
  }

  request.log.error(error);
  return reply.code(500).send({ error: 'INTERNAL_ERROR', message: 'Something went wrong' });
}
