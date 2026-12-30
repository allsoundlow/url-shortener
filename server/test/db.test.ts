import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';

import { sql } from 'kysely';

import { buildApp } from '../src/app.ts';
import { createDb } from '../src/db.ts';
import { makeMetrics } from '../src/metrics.ts';
import { testConfig } from './test-config.ts';

const db = createDb(testConfig, makeMetrics());

beforeEach(() => sql`TRUNCATE urls`.execute(db));
after(() => db.destroy());

test('urls row matches the table types', async () => {
  const row = await db
    .insertInto('urls')
    .values({ shortUrl: 'abc', longUrl: 'https://example.com' })
    .returningAll()
    .executeTakeFirstOrThrow();

  assert.equal(typeof row.id, 'string');
  assert.equal(row.shortUrl, 'abc');
  assert.equal(row.longUrl, 'https://example.com');
  assert.ok(row.createdAt instanceof Date);
  assert.equal(row.expiresAt, null);
});

test('short_url is unique and case-sensitive', async () => {
  const insert = (shortUrl: string) =>
    db.insertInto('urls').values({ shortUrl, longUrl: 'https://example.com' }).execute();

  await insert('abc');
  await insert('ABC');
  await assert.rejects(insert('abc'), { code: '23505' });
});

test('app.close() destroys the db', async () => {
  const appDb = createDb(testConfig, makeMetrics());
  const app = buildApp({
    db: appDb,
    config: testConfig,
    metrics: makeMetrics(),
    serverOptions: { logger: false },
  });
  await sql`SELECT 1`.execute(appDb);

  await app.close();

  await assert.rejects(sql`SELECT 1`.execute(appDb), /destroyed/);
});
