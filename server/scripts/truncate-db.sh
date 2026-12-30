#!/bin/sh
# Rebuilds the development database: drops everything, runs all migrations, adds demo URLs.
set -eu

cd "$(dirname "$0")/.."

# Also drops the migration history, so every migration runs again.
docker compose exec -T postgres psql -U bitly -d bitly -q -v ON_ERROR_STOP=1 \
  -c 'DROP SCHEMA public CASCADE' -c 'CREATE SCHEMA public'

pnpm migrate up
node --env-file=.env test/seed-data.ts
