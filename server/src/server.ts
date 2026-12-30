import { collectDefaultMetrics } from '@prometheus-io/client';

import { buildApp } from './app.ts';
import { config } from './config.ts';
import { createDb } from './db.ts';
import { makeMetrics } from './metrics.ts';
import { buildMetricsApp } from './metrics-app.ts';
import { makeServerOptions } from './server-options.ts';

const metrics = makeMetrics();
collectDefaultMetrics({ register: metrics.registry });

const serverOptions = makeServerOptions(config);
const app = buildApp({ db: createDb(config, metrics), config, metrics, serverOptions });
const metricsApp = buildMetricsApp({ registry: metrics.registry, serverOptions });

// Finishes active requests, then closes database connections. SIGTERM: deploy, SIGINT: Ctrl+C.
// `once`: repeating the same signal kills a stuck process.
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.once(signal, async () => {
    await app.close();
    await metricsApp.close();
  });
}

// 0.0.0.0 makes the ports reachable from outside a Docker container.
await metricsApp.listen({ port: config.metrics.port, host: '0.0.0.0' });
await app.listen({ port: config.http.port, host: '0.0.0.0' });
