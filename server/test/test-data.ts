import { sql } from 'kysely';

import type { Db, NewUrl } from '../src/db.ts';

export type TestData = { urls: Partial<NewUrl>[] };

// short_url is unique, so each row needs its own default.
const defaultUrl = (index: number): NewUrl => ({
  shortUrl: `default${index}`,
  longUrl: `https://example.com/${index}`,
});

function fillDefaults(data: TestData): { urls: NewUrl[] } {
  return { urls: data.urls.map((url, index) => ({ ...defaultUrl(index), ...url })) };
}

// Returns a hook: `before(setup(db, data))`. Use `beforeEach` if the tests change the rows.
export function setup(db: Db, data: TestData): () => Promise<void> {
  return async () => {
    await cleanupDb(db);

    const { urls } = fillDefaults(data);
    // An empty insert is invalid SQL.
    if (urls.length > 0) await db.insertInto('urls').values(urls).execute();
  };
}

async function cleanupDb(db: Db): Promise<void> {
  await sql`TRUNCATE urls`.execute(db);
}
