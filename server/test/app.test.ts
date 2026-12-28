import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildTestApp } from './build-test-app.ts';

test('GET /_health returns 200', async (t) => {
  const app = buildTestApp();
  t.after(() => app.close());

  const response = await app.inject({ method: 'GET', url: '/_health' });

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.json(), { status: 'ok' });
});
