import type { UrlRepository } from './repository.ts';

const MAX_ATTEMPTS = 5;

export class AliasTakenError extends Error {
  constructor() {
    super('This alias is already taken');
  }
}

type CreateUrlDeps = {
  urls: UrlRepository;
  generateCode: (longUrl: string) => string;
  onCollision: () => void;
};
type CreateUrlInput = { longUrl: string; customAlias?: string; expiresAt?: Date };

/** Saves the URL and returns its short code. */
export type CreateUrl = (input: CreateUrlInput) => Promise<string>;

export function makeCreateUrl({ urls, generateCode, onCollision }: CreateUrlDeps): CreateUrl {
  return async ({ longUrl, customAlias, expiresAt }) => {
    if (customAlias !== undefined) {
      const inserted = await urls.insertIfFree({ shortUrl: customAlias, longUrl, expiresAt });
      if (!inserted) throw new AliasTakenError();
      return customAlias;
    }

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      const code = generateCode(longUrl);
      if (await urls.insertIfFree({ shortUrl: code, longUrl, expiresAt })) return code;
      onCollision();
    }
    throw new Error(`No unique short code after ${MAX_ATTEMPTS} attempts`);
  };
}
