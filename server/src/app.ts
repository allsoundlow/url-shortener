import Fastify, { type FastifyInstance, type FastifyServerOptions } from 'fastify';

type AppDeps = { serverOptions: FastifyServerOptions };

export function buildApp({ serverOptions }: AppDeps): FastifyInstance {
  const app = Fastify(serverOptions);

  app.get('/_health', async () => ({ status: 'ok' }));

  return app;
}
