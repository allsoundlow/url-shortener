# Server: agent notes

Fastify service for Bitly. Read [../AGENTS.md](../AGENTS.md) first: universal rules live there. This file adds backend rules.

Design, API contract and data model are in [architecture.md](../docs/architecture.md). Read it before changing behavior.

## Stack

Node.js 26 LTS, TypeScript without a build step, Fastify, Zod, Kysely + `pg`, node-pg-migrate, Pino, `@prometheus-io/client`, `node:test`, pnpm.

## Commands

- `pnpm dev`: start with `.env`, restart on changes
- `pnpm test`: all tests, needs the test database. `pnpm test -g "alias"` runs only tests whose name matches the regular expression
- `pnpm typecheck`: `tsc --noEmit`
- `pnpm migrate up`: apply migrations (`down` reverts the last one, `create <name> -j sql` adds one)
- `scripts/truncate-db.sh`: rebuild the development database: drop everything, run all migrations, add 10 demo URLs
- `load-test/seed.sh [rows] [code length]`: replace all rows in the development database with generated ones (default 10M) and write URL files for `siege`
- `load-test/run.sh health|reads|writes|mix [concurrency...]`: load test the Compose server, print a CSV row per level

From the repo root:

- `docker compose up -d`: start what `pnpm dev` needs: PostgreSQL (port 5433), VictoriaMetrics (8428), Grafana (3001) and metrics exporters
- `docker compose --profile full up -d --build`: run everything in Docker: the above plus migrations, server and nginx (8080), which serves the UI and balances load. Add `--no-recreate --scale server=3` for more servers
- `pnpm lint`, `pnpm format`: ESLint and Prettier for the whole repo

Run `pnpm typecheck`, `pnpm test` and `pnpm lint` before calling a task done.

## Layout (to be created during build)

```text
server/
├── .env.example              # All variables with development values
├── load-test/                # Seed and siege scripts, siege config
├── migrations/               # SQL migrations
├── scripts/
│   ├── test.sh               # Runs tests, optionally filtered by name
│   └── truncate-db.sh        # Rebuilds the development database, adds demo URLs
├── src/
│   ├── server.ts             # Entry point: starts the app, handles shutdown
│   ├── app.ts                # Builds the Fastify app: wiring, metrics hook
│   ├── error-handler.ts      # Maps errors to status codes and error codes
│   ├── server-options.ts     # Fastify constructor options
│   ├── zod-adapter.ts        # Connects Zod schemas to Fastify validation and types
│   ├── config.ts             # The only place that reads process.env
│   ├── metrics.ts            # Metric definitions
│   ├── metrics-app.ts        # Serves /metrics on its own port
│   ├── db.ts                 # Kysely instance and table types
│   └── urls/
│       ├── routes.ts         # Fastify plugin: schemas, status codes
│       ├── create-url.ts     # Use case: alias or generated code, retry on collision
│       ├── get-url.ts        # Use case: find the URL, check expiration
│       ├── repository.ts     # Database queries
│       └── short-code.ts     # Hashing and base62, no I/O
└── test/                     # Tests and test setup
```

## Layers

- Routes handle HTTP and call use cases. No queries, no business rules.
- Use cases hold business rules. No HTTP, no SQL.
- Only `repository.ts` queries the database. PostgreSQL error codes stay inside it.
- Write use cases and repositories as factory functions: `makeCreateUrl({ urls, generateCode })`. No classes.
- Wire dependencies in `app.ts` and pass use cases to routes as plugin options. Do not use `fastify.decorate` for them.

## Code style

- Use only erasable TypeScript syntax: no `enum`, parameter properties, runtime `namespace` or decorators.
- Import local files with the `.ts` extension and types with `import type`. No path aliases.
- Add explicit types to exported functions. Let TypeScript infer locals.
- Use `async` route handlers. No sync I/O in the request path.
- Name files in kebab-case.

## Validation and errors

- Validate requests with Zod schemas in routes, through `zod-adapter.ts`. Do not validate again in use cases.
- Do not put Zod schemas in `schema.response`.
- Throw domain errors such as `AliasTakenError` from use cases. Only the error handler in `error-handler.ts` maps them to status codes.
- Do not catch an error only to log and rethrow it.

## Configuration

- Read `process.env` only in `config.ts`. Import `config.ts` only in entry points (`server.ts`, `test/seed-data.ts`); pass values as arguments elsewhere.
- Fail at startup if a required variable is missing. No fallbacks that hide it.
- When adding a variable, update `config.ts`, `.env.example`, `docker-compose.yml` and the table in `architecture.md`.

## Database

- Change the schema only through SQL migrations. Never edit an applied migration; add a new one.
- Update the table types in `db.ts` in the same commit as the migration.
- Use snake_case in SQL and camelCase in TypeScript. `CamelCasePlugin` converts.
- Do not keep state between requests in memory. Other server instances would not see it.

## Tests

- Unit tests cover pure code and never touch the database.
- Use case and route tests use the real test database. Do not fake `db` or the repository.
- Seed rows per `describe` with `before(setup(db, data))` from `test/test-data.ts`. Use `beforeEach` if the tests change rows. Set every field you assert on in `data`; `setup` fills the rest with defaults.
- Test routes with `inject` through `buildTestApp()`, and close the app after the test.
- Mirror `src/`: `src/urls/create-url.ts` → `test/urls/create-url.test.ts`.

## Dependencies

- Prefer built-ins: `node:crypto`, `node:test`, `URL`, `Date`, `fetch`.
- Do not add without a stated reason: `dotenv`, `lodash`, `uuid`, `nanoid`, `axios`, date libraries, DI containers, `fastify-plugin`, `@fastify/autoload`, `@fastify/env`, `fastify-type-provider-zod`.

## Metrics

- Label requests by route pattern (`/:shortCode`), never by the real path or short code.
