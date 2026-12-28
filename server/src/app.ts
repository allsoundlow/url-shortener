import Fastify, { type FastifyInstance, type FastifyServerOptions } from 'fastify';

import type { Db } from './db.ts';

type AppDeps = { db: Db; serverOptions: FastifyServerOptions };

export function buildApp({ db, serverOptions }: AppDeps): FastifyInstance {
  const app = Fastify(serverOptions);
  app.addHook('onClose', () => db.destroy());

  app.get('/_health', async () => ({ status: 'ok' }));

  return app;
}
