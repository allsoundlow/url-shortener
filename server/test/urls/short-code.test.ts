import assert from 'node:assert/strict';
import { test } from 'node:test';

import { generateShortCode } from '../../src/urls/short-code.ts';

const longUrl = 'https://example.com';

test('returns a base62 code of the requested length', () => {
  for (const length of [1, 4, 7, 12]) {
    assert.match(generateShortCode(longUrl, length), new RegExp(`^[0-9A-Za-z]{${length}}$`));
  }
});

test('returns a different code for the same URL', () => {
  assert.notEqual(generateShortCode(longUrl, 7), generateShortCode(longUrl, 7));
});
