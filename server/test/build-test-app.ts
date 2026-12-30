import type { FastifyInstance } from 'fastify';

import { buildApp } from '../src/app.ts';
import { createDb } from '../src/db.ts';
import { makeMetrics, type Metrics } from '../src/metrics.ts';
import { testConfig } from './test-config.ts';

// Each app gets its own pool, because app.close() destroys it.
export function buildTestApp(metrics: Metrics = makeMetrics()): FastifyInstance {
  return buildApp({
    db: createDb(testConfig, metrics),
    config: testConfig,
    metrics,
    serverOptions: { logger: false },
  });
}
