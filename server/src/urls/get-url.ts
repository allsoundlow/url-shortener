import type { UrlRepository } from './repository.ts';

export class UrlNotFoundError extends Error {
  constructor() {
    super('This short URL does not exist');
  }
}

export class UrlExpiredError extends Error {
  constructor() {
    super('This short URL has expired');
  }
}

type GetUrlDeps = { urls: UrlRepository };

/** Returns the long URL for a short code. */
export type GetUrl = (shortCode: string) => Promise<string>;

export function makeGetUrl({ urls }: GetUrlDeps): GetUrl {
  return async (shortCode) => {
    const url = await urls.findByShortUrl(shortCode);
    if (url === undefined) throw new UrlNotFoundError();
    if (url.expiresAt !== null && url.expiresAt.getTime() <= Date.now())
      throw new UrlExpiredError();
    return url.longUrl;
  };
}
