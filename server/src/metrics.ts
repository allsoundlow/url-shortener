import { Counter, Gauge, Histogram, Registry } from '@prometheus-io/client';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { LogEvent } from 'kysely';
import type { Pool } from 'pg';

// Seconds. Starts at 0.5 ms, because an indexed lookup takes about a millisecond.
const DURATION_BUCKETS = [
  0.0005, 0.001, 0.0025, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5,
];

export type Metrics = {
  registry: Registry;
  observeRequest: (request: FastifyRequest, reply: FastifyReply) => void;
  observeQuery: (event: LogEvent) => void;
  observePool: (pool: Pool) => void;
  countCollision: () => void;
};

// A new registry per call, so tests do not share metrics.
export function makeMetrics(): Metrics {
  const registry = new Registry();
  const registers = [registry];

  const requestDuration = new Histogram({
    name: 'http_request_duration_seconds',
    help: 'HTTP request duration in seconds',
    labelNames: ['method', 'route', 'status'],
    buckets: DURATION_BUCKETS,
    registers,
  });

  const queryDuration = new Histogram({
    name: 'db_query_duration_seconds',
    help: 'Database query duration in seconds, without waiting for a connection',
    labelNames: ['operation', 'result'],
    buckets: DURATION_BUCKETS,
    registers,
  });

  const collisions = new Counter({
    name: 'short_code_collisions_total',
    help: 'Generated short codes that were already taken',
    registers,
  });

  return {
    registry,

    observeRequest(request, reply) {
      requestDuration.observe(
        {
          method: request.method,
          // The pattern, not the path: each short code would create a new time series.
          route: request.routeOptions.url ?? 'unmatched',
          status: reply.statusCode,
        },
        reply.elapsedTime / 1000,
      );
    },

    observeQuery({ level, query, queryDurationMillis }) {
      queryDuration.observe(
        {
          // SelectQueryNode → select
          operation: query.query.kind.replace(/(Query)?Node$/, '').toLowerCase(),
          result: level === 'error' ? 'error' : 'ok',
        },
        queryDurationMillis / 1000,
      );
    },

    observePool(pool) {
      new Gauge({
        name: 'db_pool_connections',
        help: 'Open database connections by state',
        labelNames: ['state'],
        registers,
        collect() {
          this.set({ state: 'active' }, pool.totalCount - pool.idleCount);
          this.set({ state: 'idle' }, pool.idleCount);
        },
      });
      new Gauge({
        name: 'db_pool_waiting_requests',
        help: 'Requests waiting for a database connection',
        registers,
        collect() {
          this.set(pool.waitingCount);
        },
      });
    },

    countCollision() {
      collisions.inc();
    },
  };
}
