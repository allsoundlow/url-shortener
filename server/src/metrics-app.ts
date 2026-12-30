import type { Registry } from '@prometheus-io/client';
import Fastify, { type FastifyInstance, type FastifyServerOptions } from 'fastify';

type MetricsAppDeps = { registry: Registry; serverOptions: FastifyServerOptions };

// A separate app on its own port, so metrics are not reachable through the public one.
export function buildMetricsApp({ registry, serverOptions }: MetricsAppDeps): FastifyInstance {
  // Drops a scrape in progress on shutdown. Otherwise its keep-alive connection could delay the exit.
  const app = Fastify({ ...serverOptions, forceCloseConnections: true });

  app.get('/metrics', async (_request, reply) => {
    reply.header('content-type', registry.contentType);
    return registry.metrics();
  });

  return app;
}
