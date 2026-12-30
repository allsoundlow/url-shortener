import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';

import { createDb } from '../../src/db.ts';
import { makeMetrics } from '../../src/metrics.ts';
import { makeGetUrl, UrlExpiredError, UrlNotFoundError } from '../../src/urls/get-url.ts';
import { makeUrlRepository } from '../../src/urls/repository.ts';
import { testConfig } from '../test-config.ts';
import { setup } from '../test-data.ts';

const longUrl = 'https://example.com/long';
const expiresAt = new Date('2100-01-01T00:00:00Z');

describe('getUrl', () => {
  const db = createDb(testConfig, makeMetrics());
  const getUrl = makeGetUrl({ urls: makeUrlRepository(db) });

  before(
    setup(db, {
      urls: [
        { shortUrl: 'forever', longUrl, expiresAt: null },
        { shortUrl: 'expiring', longUrl, expiresAt },
      ],
    }),
  );
  after(() => db.destroy());

  test('returns the long URL if there is no expiration', async () => {
    assert.equal(await getUrl('forever'), longUrl);
  });

  test('returns the long URL until the expiration time', async (t) => {
    t.mock.timers.enable({ apis: ['Date'], now: expiresAt.getTime() - 1 });

    assert.equal(await getUrl('expiring'), longUrl);
  });

  test('rejects an expired URL from the exact expiration time', async (t) => {
    t.mock.timers.enable({ apis: ['Date'], now: expiresAt });

    await assert.rejects(getUrl('expiring'), UrlExpiredError);
  });

  test('rejects an unknown code', async () => {
    await assert.rejects(getUrl('unknown'), UrlNotFoundError);
  });

  test('is case-sensitive', async () => {
    await assert.rejects(getUrl('FOREVER'), UrlNotFoundError);
  });
});
