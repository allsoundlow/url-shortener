import { type FastifyServerOptions, LogController } from 'fastify';

import type { Config } from './config.ts';

export function makeServerOptions(config: Pick<Config, 'log'>): FastifyServerOptions {
  return {
    logger: { level: config.log.level },
    // Per-request logs would skew load tests. Request metrics cover this instead.
    logController: new LogController({ disableRequestLogging: true }),
  };
}
