import type { Db, NewUrl, Url } from '../db.ts';

export type UrlRepository = {
  /** Returns false if the short URL is already taken. */
  insertIfFree: (url: NewUrl) => Promise<boolean>;
  findByShortUrl: (shortUrl: string) => Promise<Pick<Url, 'longUrl' | 'expiresAt'> | undefined>;
};

export function makeUrlRepository(db: Db): UrlRepository {
  return {
    async insertIfFree(url) {
      const row = await db
        .insertInto('urls')
        .values(url)
        .onConflict((oc) => oc.column('shortUrl').doNothing())
        .returning('id')
        .executeTakeFirst();
      return row !== undefined;
    },

    findByShortUrl(shortUrl) {
      return db
        .selectFrom('urls')
        .select(['longUrl', 'expiresAt'])
        .where('shortUrl', '=', shortUrl)
        .executeTakeFirst();
    },
  };
}
