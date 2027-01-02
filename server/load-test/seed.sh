#!/bin/sh
# Deletes all URLs, adds generated ones and writes URL files for siege.
# Usage: seed.sh [rows] [code length]
set -eu

cd "$(dirname "$0")"

rows=${1:-10000000}
length=${2:-7}
# Not localhost: siege tries only its IPv6 address, while Compose publishes on IPv4.
base_url=${BASE_URL:-http://127.0.0.1:8080}
sample=100000

psql() {
  docker compose exec -T postgres psql -U bitly -d bitly -q -v ON_ERROR_STOP=1 "$@"
}

# Base62 digits of n, lowest first, like short-code.ts.
code="''"
divisor=1
i=0
while [ "$i" -lt "$length" ]; do
  code="$code || substr('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', (n / $divisor % 62)::int + 1, 1)"
  divisor=$((divisor * 62))
  i=$((i + 1))
done

# Building the indexes after the insert is much faster. 10% extra numbers replace duplicates.
# Random order, so neighbours in the index are not neighbours in the table.
psql <<SQL
BEGIN;
TRUNCATE urls RESTART IDENTITY;
ALTER TABLE urls DROP CONSTRAINT urls_pkey, DROP CONSTRAINT urls_short_url_key;
INSERT INTO urls (short_url, long_url)
SELECT $code, 'https://example.com/articles/' || md5(n::text)
FROM (
  SELECT n FROM (
    SELECT DISTINCT random(0::bigint, $divisor::bigint - 1) AS n
    FROM generate_series(1, $rows + $rows / 10)
  ) AS numbers
  ORDER BY random()
  LIMIT $rows
) AS picked;
ALTER TABLE urls ADD PRIMARY KEY (id), ADD UNIQUE (short_url);
COMMIT;
VACUUM ANALYZE urls;
CHECKPOINT;
SQL

mkdir -p data
echo "$rows" > data/rows

# Rows are in random order already, so evenly spaced ids are a random sample of codes.
psql -At -c "SELECT '$base_url/' || short_url FROM urls WHERE id % greatest($rows / $sample, 1) = 0" > data/reads.txt
awk -v url="$base_url/urls" 'BEGIN {
  for (i = 1; i <= 1000; i++) printf "%s POST {\"longUrl\":\"https://example.com/new/%d\"}\n", url, i
}' > data/writes.txt
# siege picks lines at random, so the share of lines is the share of requests.
cat data/reads.txt data/writes.txt > data/mix.txt
echo "$base_url/_health" > data/health.txt

psql -c "SELECT count(*), pg_size_pretty(pg_table_size('urls')) AS table, pg_size_pretty(pg_indexes_size('urls')) AS indexes FROM urls"
