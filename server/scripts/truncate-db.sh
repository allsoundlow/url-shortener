#!/bin/sh
# Deletes all rows from the development database. Keeps the schema and migration history.
set -eu

cd "$(dirname "$0")/../.."

docker compose exec -T postgres psql -U bitly -d bitly -v ON_ERROR_STOP=1 <<'SQL'
DO $$
DECLARE
  tables text;
BEGIN
  SELECT string_agg(format('%I.%I', schemaname, tablename), ', ') INTO tables
  FROM pg_tables
  WHERE schemaname = 'public' AND tablename <> 'pgmigrations';

  IF tables IS NOT NULL THEN
    EXECUTE 'TRUNCATE ' || tables || ' RESTART IDENTITY';
  END IF;
END
$$;
SQL

echo 'Database truncated'
