import type { FastifyInstance } from 'fastify';

import { buildApp } from '../src/app.ts';

export function buildTestApp(): FastifyInstance {
  return buildApp({ serverOptions: { logger: false } });
}
