import assert from 'node:assert/strict';
import { after, beforeEach, describe, test } from 'node:test';

import { sql } from 'kysely';

import { buildApp } from '../../src/app.ts';
import { createDb } from '../../src/db.ts';
import { buildTestApp } from '../build-test-app.ts';
import { testConfig } from '../test-config.ts';
import { setup } from '../test-data.ts';

const longUrl = 'https://example.com/long/path';

describe('POST /urls', () => {
  const db = createDb(testConfig);
  const app = buildTestApp();

  beforeEach(setup(db, { urls: [{ shortUrl: 'taken' }] }));
  after(async () => {
    await app.close();
    await db.destroy();
  });

  const post = (payload: object) => app.inject({ method: 'POST', url: '/urls', payload });
  const findUrl = (shortUrl: string) =>
    db.selectFrom('urls').selectAll().where('shortUrl', '=', shortUrl).executeTakeFirst();

  test('returns 201 with a generated code of the configured length', async () => {
    const response = await post({ longUrl });

    assert.equal(response.statusCode, 201);
    assert.match(response.json().shortUrl, /^http:\/\/short\.test\/[0-9A-Za-z]{7}$/);
  });

  test('returns 201 with the custom alias and saves the expiration', async () => {
    const response = await post({
      longUrl,
      customAlias: 'my_custom',
      expiresAt: '2100-01-01T00:00:00Z',
    });

    assert.equal(response.statusCode, 201);
    assert.deepEqual(response.json(), { shortUrl: 'http://short.test/my_custom' });
    const row = await findUrl('my_custom');
    assert.equal(row?.longUrl, longUrl);
    assert.deepEqual(row?.expiresAt, new Date('2100-01-01T00:00:00Z'));
  });

  test('saves the long URL percent-encoded', async () => {
    const response = await post({
      longUrl: 'https://example.com/é\u0000/a',
      customAlias: 'encoded',
    });

    assert.equal(response.statusCode, 201);
    assert.equal((await findUrl('encoded'))?.longUrl, 'https://example.com/%C3%A9%00/a');
  });

  test('returns 409 if the alias is taken', async () => {
    const response = await post({ longUrl, customAlias: 'taken' });

    assert.equal(response.statusCode, 409);
    assert.deepEqual(response.json(), {
      error: 'ALIAS_TAKEN',
      message: 'This alias is already taken',
    });
  });

  const invalidBodies: Record<string, object> = {
    'missing longUrl': {},
    'not a URL': { longUrl: 'example' },
    'unsupported protocol': { longUrl: 'ftp://example.com' },
    'too long URL': { longUrl: `https://example.com/${'a'.repeat(2048)}` },
    'too short alias': { longUrl, customAlias: 'ab' },
    'too long alias': { longUrl, customAlias: 'a'.repeat(33) },
    'alias starting with _': { longUrl, customAlias: '_health' },
    'alias with invalid characters': { longUrl, customAlias: 'a/b' },
    'reserved alias': { longUrl, customAlias: 'urls' },
    'expiration that is not a date': { longUrl, expiresAt: 'tomorrow' },
    'expiration not in UTC': { longUrl, expiresAt: '2100-01-01T02:00:00+02:00' },
    'expiration in the past': { longUrl, expiresAt: '2020-01-01T00:00:00Z' },
  };

  for (const [name, body] of Object.entries(invalidBodies)) {
    test(`returns 400: ${name}`, async () => {
      const response = await post(body);

      assert.equal(response.statusCode, 400);
      assert.equal(response.json().error, 'INVALID_REQUEST');
    });
  }

  test('returns 400 for malformed JSON', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/urls',
      headers: { 'content-type': 'application/json' },
      payload: '{',
    });

    assert.equal(response.statusCode, 400);
    assert.equal(response.json().error, 'INVALID_REQUEST');
  });

  test('returns 500 without details if the database fails', async (t) => {
    const brokenDb = createDb(testConfig);
    const brokenApp = buildApp({
      db: brokenDb,
      config: testConfig,
      serverOptions: { logger: false },
    });
    t.after(() => brokenApp.close());
    // Kysely ignores destroy() before the first query.
    await sql`SELECT 1`.execute(brokenDb);
    await brokenDb.destroy();

    const response = await brokenApp.inject({ method: 'POST', url: '/urls', payload: { longUrl } });

    assert.equal(response.statusCode, 500);
    assert.deepEqual(response.json(), { error: 'INTERNAL_ERROR', message: 'Something went wrong' });
  });
});
