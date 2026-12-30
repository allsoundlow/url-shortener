import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';

import { sql } from 'kysely';

import { createDb } from '../src/db.ts';
import { makeMetrics } from '../src/metrics.ts';
import { buildMetricsApp } from '../src/metrics-app.ts';
import { buildTestApp } from './build-test-app.ts';
import { testConfig } from './test-config.ts';
import { setup } from './test-data.ts';

describe('metrics', () => {
  const db = createDb(testConfig, makeMetrics());
  before(setup(db, { urls: [{ shortUrl: 'known' }] }));
  after(() => db.destroy());

  test('counts requests by route pattern and status', async (t) => {
    const metrics = makeMetrics();
    const app = buildTestApp(metrics);
    t.after(() => app.close());

    for (const url of ['/known', '/known', '/missing', '/no/route']) await app.inject({ url });

    const output = await metrics.registry.metrics();
    const count = (labels: string) => `http_request_duration_seconds_count{${labels}}`;
    assertLine(output, `${count('method="GET",route="/:shortCode",status="302"')} 2`);
    assertLine(output, `${count('method="GET",route="/:shortCode",status="404"')} 1`);
    assertLine(output, `${count('method="GET",route="unmatched",status="404"')} 1`);
  });

  test('times queries by operation and result', async (t) => {
    const metrics = makeMetrics();
    const metricsDb = createDb(testConfig, metrics);
    t.after(() => metricsDb.destroy());

    await metricsDb.selectFrom('urls').select('id').execute();
    const duplicate = { shortUrl: 'known', longUrl: 'https://example.com' };
    await assert.rejects(metricsDb.insertInto('urls').values(duplicate).execute());

    const output = await metrics.registry.metrics();
    assertLine(output, 'db_query_duration_seconds_count{operation="select",result="ok"} 1');
    assertLine(output, 'db_query_duration_seconds_count{operation="insert",result="error"} 1');
  });

  test('reports active, idle and waiting pool usage', async (t) => {
    const metrics = makeMetrics();
    const metricsDb = createDb(testConfig, metrics);
    t.after(() => metricsDb.destroy());

    // The test pool has 2 connections, so the third query waits.
    const queries = [1, 2, 3].map(() => sql`SELECT pg_sleep(0.3)`.execute(metricsDb));
    await new Promise((resolve) => setTimeout(resolve, 100));
    const busy = await metrics.registry.metrics();
    await Promise.all(queries);
    const idle = await metrics.registry.metrics();

    assertLine(busy, 'db_pool_connections{state="active"} 2');
    assertLine(busy, 'db_pool_waiting_requests 1');
    assertLine(idle, 'db_pool_connections{state="idle"} 2');
    assertLine(idle, 'db_pool_waiting_requests 0');
  });

  test('GET /metrics is served by the metrics app only', async (t) => {
    const metrics = makeMetrics();
    metrics.countCollision();
    const app = buildTestApp(metrics);
    const metricsApp = buildMetricsApp({
      registry: metrics.registry,
      serverOptions: { logger: false },
    });
    t.after(() => Promise.all([app.close(), metricsApp.close()]));

    const response = await metricsApp.inject({ url: '/metrics' });
    assert.equal(response.statusCode, 200);
    assert.equal(response.headers['content-type'], metrics.registry.contentType);
    assertLine(response.body, 'short_code_collisions_total 1');

    // On the public app this is just an unknown short code.
    assert.equal((await app.inject({ url: '/metrics' })).statusCode, 404);
  });
});

function assertLine(output: string, line: string): void {
  assert.ok(output.split('\n').includes(line), `Missing "${line}" in:\n${output}`);
}
