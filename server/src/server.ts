import { buildApp } from './app.ts';
import { config } from './config.ts';
import { createDb } from './db.ts';
import { makeServerOptions } from './server-options.ts';

const app = buildApp({ db: createDb(config), config, serverOptions: makeServerOptions(config) });

// Finishes active requests, then closes database connections. SIGTERM: deploy, SIGINT: Ctrl+C.
// `once`: repeating the same signal kills a stuck process.
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.once(signal, () => app.close());
}

// 0.0.0.0 makes the port reachable from outside a Docker container.
await app.listen({ port: config.http.port, host: '0.0.0.0' });
