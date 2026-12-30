import type { Config } from '../src/config.ts';

export const testConfig: Pick<Config, 'db' | 'http' | 'shortCode'> = {
  db: { url: 'postgres://bitly:bitly@localhost:5433/bitly_test', poolSize: 2 },
  http: { port: 3000, baseUrl: 'http://short.test' },
  shortCode: { length: 7 },
};
