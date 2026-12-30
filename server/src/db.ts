import {
  CamelCasePlugin,
  type ColumnType,
  type GeneratedAlways,
  type Insertable,
  Kysely,
  PostgresDialect,
  type Selectable,
} from 'kysely';
import { Pool } from 'pg';

import type { Config } from './config.ts';
import type { Metrics } from './metrics.ts';

type UrlsTable = {
  // pg returns bigint as a string, because it may not fit into a JS number.
  id: GeneratedAlways<string>;
  shortUrl: string;
  longUrl: string;
  createdAt: ColumnType<Date, Date | undefined, never>;
  expiresAt: Date | null;
};

type Database = { urls: UrlsTable };
export type Url = Selectable<UrlsTable>;
export type NewUrl = Insertable<UrlsTable>;

export type Db = Kysely<Database>;

export function createDb(
  { db }: Pick<Config, 'db'>,
  metrics: Pick<Metrics, 'observePool' | 'observeQuery'>,
): Db {
  const pool = new Pool({ connectionString: db.url, max: db.poolSize });
  // Without a listener, a dropped idle connection (e.g. PostgreSQL restart) crashes the process.
  // The pool replaces the connection itself.
  pool.on('error', (error) => console.error('Idle database connection failed', error));
  metrics.observePool(pool);

  return new Kysely<Database>({
    dialect: new PostgresDialect({ pool }),
    plugins: [new CamelCasePlugin()],
    log: metrics.observeQuery,
  });
}
