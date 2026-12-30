// Fills the development database with demo URLs. Deletes all existing rows first.
// Called by scripts/truncate-db.sh. test/siege-urls.txt requests the same short codes.
import { config } from '../src/config.ts';
import { createDb } from '../src/db.ts';
import { makeMetrics } from '../src/metrics.ts';
import { setup } from './test-data.ts';

const urls = Array.from({ length: 10 }, (_, index) => ({
  shortUrl: `demo${index + 1}`,
  longUrl: `https://example.com/demo/${index + 1}`,
}));

const db = createDb(config, makeMetrics());
try {
  await setup(db, { urls })();
  console.log(`Seeded ${urls.length} URLs`);
} finally {
  await db.destroy();
}
