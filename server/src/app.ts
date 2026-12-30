import Fastify, { type FastifyInstance, type FastifyServerOptions } from 'fastify';

import type { Config } from './config.ts';
import type { Db } from './db.ts';
import { handleError } from './error-handler.ts';
import type { Metrics } from './metrics.ts';
import { makeCreateUrl } from './urls/create-url.ts';
import { makeGetUrl } from './urls/get-url.ts';
import { makeUrlRepository } from './urls/repository.ts';
import { urlRoutes } from './urls/routes.ts';
import { generateShortCode } from './urls/short-code.ts';
import { zodValidatorCompiler } from './zod-adapter.ts';

type AppDeps = {
  db: Db;
  config: Pick<Config, 'http' | 'shortCode'>;
  metrics: Pick<Metrics, 'observeRequest' | 'countCollision'>;
  serverOptions: FastifyServerOptions;
};

export function buildApp({ db, config, metrics, serverOptions }: AppDeps): FastifyInstance {
  const app = Fastify(serverOptions);
  closeConnectionsOnShutdown(app);
  app.addHook('onClose', () => db.destroy());
  app.addHook('onResponse', async (request, reply) => metrics.observeRequest(request, reply));
  app.setValidatorCompiler(zodValidatorCompiler);
  app.setErrorHandler(handleError);

  app.get('/_health', async () => ({ status: 'ok' }));

  const urls = makeUrlRepository(db);

  app.register(urlRoutes, {
    createUrl: makeCreateUrl({
      urls,
      generateCode: (longUrl) => generateShortCode(longUrl, config.shortCode.length),
      onCollision: metrics.countCollision,
    }),
    getUrl: makeGetUrl({ urls }),
    baseUrl: config.http.baseUrl,
  });

  return app;
}

// Fastify closes connections that are idle when shutdown starts. One with an active request would
// stay open after the response and block the exit until its keep-alive timeout (72 seconds).
function closeConnectionsOnShutdown(app: FastifyInstance): void {
  let closing = false;
  app.addHook('preClose', async () => {
    closing = true;
  });
  app.addHook('onSend', async (_request, reply) => {
    if (closing) reply.header('connection', 'close');
  });
}
