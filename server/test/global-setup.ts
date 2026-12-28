import { join } from 'node:path';

import { runner } from 'node-pg-migrate';
import { Client } from 'pg';

import { testConfig } from './test-config.ts';

// Called by the test runner once, before all test files.
export async function globalSetup(): Promise<void> {
  await createDatabaseIfMissing(testConfig.db.url);

  await runner({
    databaseUrl: testConfig.db.url,
    dir: join(import.meta.dirname, '../migrations'),
    migrationsTable: 'pgmigrations',
    direction: 'up',
    log: () => {},
  });
}

async function createDatabaseIfMissing(databaseUrl: string): Promise<void> {
  const url = new URL(databaseUrl);
  const name = url.pathname.slice(1);
  // CREATE DATABASE needs a connection to a database that already exists.
  url.pathname = '/postgres';

  const client = new Client({ connectionString: url.href });
  await client.connect();
  try {
    const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);
    if (rowCount === 0) await client.query(`CREATE DATABASE ${client.escapeIdentifier(name)}`);
  } finally {
    await client.end();
  }
}
