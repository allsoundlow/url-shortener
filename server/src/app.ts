import Fastify, { type FastifyInstance, type FastifyServerOptions } from 'fastify';

import type { Config } from './config.ts';
import type { Db } from './db.ts';
import { handleError } from './error-handler.ts';
import { makeCreateUrl } from './urls/create-url.ts';
import { makeGetUrl } from './urls/get-url.ts';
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
    getUrl: makeGetUrl({ urls }),
    baseUrl: config.http.baseUrl,
  });

  return app;
}
