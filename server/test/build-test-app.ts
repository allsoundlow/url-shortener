import type { FastifyInstance } from 'fastify';

import { buildApp } from '../src/app.ts';
import { createDb } from '../src/db.ts';
import { testConfig } from './test-config.ts';

// Each app gets its own pool, because app.close() destroys it.
export function buildTestApp(): FastifyInstance {
  return buildApp({
    db: createDb(testConfig),
    config: testConfig,
    serverOptions: { logger: false },
  });
}
