import { buildApp } from './app.ts';
import { config } from './config.ts';
import { makeServerOptions } from './server-options.ts';

const app = buildApp({ serverOptions: makeServerOptions(config) });

// 0.0.0.0 makes the port reachable from outside a Docker container.
await app.listen({ port: config.http.port, host: '0.0.0.0' });
