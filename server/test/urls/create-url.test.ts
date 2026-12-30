import assert from 'node:assert/strict';
import { after, beforeEach, describe, test } from 'node:test';

import { createDb } from '../../src/db.ts';
import { AliasTakenError, makeCreateUrl } from '../../src/urls/create-url.ts';
import { makeUrlRepository } from '../../src/urls/repository.ts';
import { testConfig } from '../test-config.ts';
import { setup } from '../test-data.ts';

const longUrl = 'https://example.com/new';

describe('createUrl', () => {
  const db = createDb(testConfig);
  const urls = makeUrlRepository(db);

  beforeEach(setup(db, { urls: [{ shortUrl: 'taken', longUrl: 'https://example.com/old' }] }));
  after(() => db.destroy());

  const findUrl = (shortUrl: string) =>
    db.selectFrom('urls').selectAll().where('shortUrl', '=', shortUrl).executeTakeFirst();

  test('saves a generated code without expiration', async () => {
    const createUrl = makeCreateUrl({ urls, generateCode: () => 'free' });

    assert.equal(await createUrl({ longUrl }), 'free');

    const row = await findUrl('free');
    assert.equal(row?.longUrl, longUrl);
    assert.equal(row?.expiresAt, null);
  });

  test('saves a custom alias and expiration without generating a code', async (t) => {
    const generateCode = t.mock.fn(() => 'free');
    const createUrl = makeCreateUrl({ urls, generateCode });
    const expiresAt = new Date('2100-01-01T00:00:00Z');

    assert.equal(await createUrl({ longUrl, customAlias: 'mine', expiresAt }), 'mine');

    assert.equal(generateCode.mock.callCount(), 0);
    assert.deepEqual((await findUrl('mine'))?.expiresAt, expiresAt);
  });

  test('rejects a taken alias and keeps the existing row', async () => {
    const createUrl = makeCreateUrl({ urls, generateCode: () => 'free' });

    await assert.rejects(createUrl({ longUrl, customAlias: 'taken' }), AliasTakenError);

    assert.equal((await findUrl('taken'))?.longUrl, 'https://example.com/old');
  });

  test('succeeds on the fifth attempt after four collisions', async () => {
    const codes = ['taken', 'taken', 'taken', 'taken', 'free'];
    const createUrl = makeCreateUrl({ urls, generateCode: () => codes.shift()! });

    assert.equal(await createUrl({ longUrl }), 'free');
  });

  test('gives up after five collisions', async (t) => {
    const generateCode = t.mock.fn(() => 'taken');
    const createUrl = makeCreateUrl({ urls, generateCode });

    await assert.rejects(createUrl({ longUrl }), /No unique short code/);
    assert.equal(generateCode.mock.callCount(), 5);
  });
});
