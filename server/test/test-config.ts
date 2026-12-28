import type { Config } from '../src/config.ts';

export const testConfig: Pick<Config, 'db'> = {
  db: { url: 'postgres://bitly:bitly@localhost:5433/bitly_test', poolSize: 2 },
};
