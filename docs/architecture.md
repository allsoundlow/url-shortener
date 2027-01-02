# Bitly (URL shortener) Architecture: v0

## Purpose

This document describes how v0 is built: components, request flows, contracts and data model.

Goals, requirements, scope, load testing and experiments are in [overview.md](./overview.md). Backend file layout and coding rules are in [server/AGENTS.md](../server/AGENTS.md).

## High-level architecture

```mermaid
flowchart LR
    browser[Browser]
    siege[siege<br/>load generator]

    subgraph docker[Docker Compose]
        nginx[nginx<br/>serves React SPA, balances load]

        server[Server, 1 or more<br/>Fastify, serves metrics]
        db[(PostgreSQL<br/>urls)]
        vm[VictoriaMetrics]
        grafana[Grafana]
    end

    browser -->|UI, POST /urls, GET /:shortCode| nginx
    siege -->|reads, writes| nginx
    nginx -->|round robin| server
    server -->|insert, lookup| db
    vm -->|scrape /metrics| server
    vm -->|scrape| exporters[postgres_exporter<br/>cAdvisor]
    exporters -->|stats| db
    grafana -->|query| vm
```

nginx is the only entry point, in load tests too. Our tests stay well below its limit: about 27K requests per second against `GET /_health` with three servers.

## Architectural goals

- **Stateless server.** It keeps no state between requests, so later versions can run several copies.
- **Database as the source of truth.** The unique index guarantees unique codes, not application code.
- **Thin client.** The UI submits a form and shows the result. All rules live on the server.
- **Measurable.** Every request is timed and every collision is counted, because v0 exists to find bottlenecks.
- **Simple.** No layer or component without a need in v0.

## Stack

**Frontend**

- Vite + React SPA + TypeScript
- Tailwind CSS and shadcn/ui for UI

**Backend**

- Node.js 26 LTS + TypeScript, run directly without a build step (`tsc` only checks types)
- Fastify for HTTP
- Zod for request and environment config validation
- Kysely with the `pg` driver for typed database queries, with table types written by hand
- node-pg-migrate for migrations
- Pino for structured logs
- `@prometheus-io/client` for metrics
- Piscina, only for the worker threads experiment
- Built-in Node.js test runner (`node:test`) for tests

**Persistence**

- PostgreSQL

**Infrastructure**

- Docker Compose to run the whole system
- nginx to serve the UI and balance load between servers
- VictoriaMetrics for storing metrics and Grafana for dashboards
- `siege` for load testing
- pnpm as the package manager

## System boundaries

| Part | Owns | Does not do |
| --- | --- | --- |
| Client | Form, UI state, showing results and errors | Generate codes, act as the only validation |
| Server | Validation, code generation, expiration check, redirects | Keep state between requests |
| PostgreSQL | Stored URLs, uniqueness of codes | Generate codes |
| nginx | Static UI files, balancing API requests and short links between servers | Cache responses |

## Request flow

### Write: `POST /urls`

1. Validate the body with Zod. If invalid, return `400`.
2. Use the custom alias, or [generate a code](#short-code-generation).
3. Insert the row with `ON CONFLICT (short_url) DO NOTHING`. If no row comes back, the code is already taken:
   - custom alias: return `409`
   - generated code: retry with a new salt, up to 5 attempts in total, then return `500`
4. Return `201` with the short URL.

There is no "check, then insert" step: two processes could both pass the check.

### Read: `GET /:shortCode`

1. Find the row by short code.
2. If it is missing, return `404`. If it has expired, return `410`.
3. Otherwise, return `302` with the long URL.

Every read goes to the database. We expect this to be one of the first bottlenecks, and load testing will show whether it is.

Expired rows stay in the table, so their codes are not reused.

## Short code generation

Hash the long URL with a random salt (SHA-256), encode it in base62 and keep the first characters. The length is configurable. The default is 7, which gives about 3.5 trillion combinations.

Because of the salt, a retry produces a new code, and submitting the same long URL twice gives two different short URLs.

## Server process

Each server container runs one Node.js process. To add servers, run more containers: `docker compose --profile full up -d --no-recreate --scale server=3`. nginx finds new ones through Docker's DNS within a few seconds. We do not use `node:cluster`: containers need no extra code, and each has its own metrics. The effect of more servers is in the [v0 report](./v0-report.md).

- If the process crashes, Docker Compose restarts it.
- On `SIGTERM` or `SIGINT`, it stops accepting requests, finishes the active ones and closes its database connections. See [App lifecycle](#app-lifecycle).
- `DB_POOL_SIZE` is per server. The total must stay below PostgreSQL's `max_connections`.

Worker threads help with CPU-heavy work, while this server mostly waits for the database. They are only used in an [experiment](./overview.md#experiments).

## Backend design

File layout and coding rules are in [server/AGENTS.md](../server/AGENTS.md).

Code is grouped by feature. Inside `urls/`, each file is one layer:

| Layer | Knows about | Does not know about |
| --- | --- | --- |
| Routes | HTTP, use cases | Database |
| Use cases | Repository, code generation | HTTP, SQL |
| Repository | Kysely, PostgreSQL | HTTP, business rules |
| Short code | Nothing else | Everything above |

Validation is split the same way. Routes check the shape of the input: URL format, alias characters, date in the future. Use cases apply the rules that need stored data: alias taken, URL expired, retries. They throw domain errors, and the error handler maps those to status codes.

### Dependency injection

Dependencies go in one direction:

```text
db → repository → use cases → routes
```

The repository and use cases are factory functions that receive their dependencies as arguments. Only the repository gets `db`. `app.ts` wires everything once at startup and passes the use cases to the routes plugin as options:

```ts
export function buildApp({ db, config, metrics, serverOptions }: AppDeps) {
  const app = Fastify(serverOptions);
  app.addHook('onClose', () => db.destroy());

  const urls = makeUrlRepository(db);

  app.register(urlRoutes, {
    createUrl: makeCreateUrl({ urls, generateCode, onCollision: metrics.countCollision }),
    getUrl: makeGetUrl({ urls }),
  });

  return app;
}
```

The example is simplified: it leaves out the error handler, the request metrics hook and passing config values.

- **Fastify plugins are for HTTP, not for sharing dependencies.** We do not use `fastify.decorate('db', db)`. With arguments, a missing dependency is a compile error, and routes cannot skip the use cases and query the database directly. Reconsider this if many plugins need `db`.
- **No classes, base use case or DI container.** Because `generateCode` is injected, the worker threads experiment can replace it without changing the use case.

### App lifecycle

`server.ts` loads the config, creates the metrics, `db` and the server options, and passes them to `buildApp`. It also builds the metrics app, then opens both ports. On `SIGTERM` or `SIGINT` it calls `app.close()`. Fastify finishes active requests and their responses close the connection (`Connection: close`), so keep-alive clients do not delay the exit. Then the `onClose` hook closes the database connections, and the metrics app closes last.

`app.ts` does not open a port or create the database connection, so tests can build the same app with their own `db` and options.

### Server options

`server-options.ts` exports `makeServerOptions(config)`, which returns the Fastify constructor options. It takes values from `config` and does not read `process.env`.

- **Log level** comes from the config.
- **`disableRequestLogging: true`**, set through `LogController`**:** logging every request would add overhead and affect load test results. Request metrics cover this instead.
- **`forceCloseConnections` is not set to `true`:** it would drop open connections on shutdown, while we want active requests to finish.

### Zod adapter

Fastify validates with JSON Schema by default. `zod-adapter.ts` is our own small adapter that lets routes use Zod schemas instead. It exports two things:

- **Validator compiler:** runs the route's Zod schema on the request. On failure Fastify passes the error to the error handler, which returns `400`.
- **Type provider:** gives handlers the types of `request.body` and `request.params` from the same schema.

It covers requests only. Response types are checked by TypeScript.

## Frontend design

File layout and coding rules are in [client/AGENTS.md](../client/AGENTS.md).

There is one page, so there is no router and no state library.

The client calls the relative path `/urls`. nginx forwards it to the server in Docker, and the Vite dev server proxy does it in development. This avoids CORS and client-side config.

## API contract

### `POST /urls`

Request:

```json
{
  "longUrl": "https://example.com/long/path",
  "customAlias": "my_custom",
  "expiresAt": "2027-01-31T00:00:00Z"
}
```

`customAlias` and `expiresAt` are optional.

Validation:

- `longUrl`: `http` or `https` only, up to 2048 characters. Stored in normalized form (`URL.href`), so it is safe to send in the `Location` header.
- `customAlias`: 3 to 32 characters: letters, digits, `_` and `-`. It must start with a letter or digit. `urls` is reserved.
- `expiresAt`: ISO date-time in UTC (ends with `Z`), in the future.

Response, `201 Created`:

```json
{
  "shortUrl": "http://localhost:8080/my_custom"
}
```

### `GET /:shortCode`

Response: `302 Found` with the long URL in the `Location` header.

We use `302` rather than `301` because browsers may cache a `301` and skip our server, which would bypass the expiration check.

### `GET /_health`

Response: `200 OK` if the server is running. It does not use the database.

The path cannot clash with a short code: generated codes never contain `_`, and aliases cannot start with it.

## Error handling

| Status | When |
| --- | --- |
| `400 Bad Request` | Invalid input |
| `404 Not Found` | The code does not exist |
| `409 Conflict` | The custom alias is already taken |
| `410 Gone` | The URL has expired |
| `500 Internal Server Error` | No unique code after 5 attempts, or an unexpected failure such as a database error |

All errors have the same shape:

```json
{
  "error": "ALIAS_TAKEN",
  "message": "This alias is already taken"
}
```

One Fastify error handler in `error-handler.ts` builds these responses. Details of `500` errors go to the logs, not to the client.

## Data model

Table `urls`:

| Column | Type | Description |
| --- | --- | --- |
| `id` | `bigint`, identity | Primary key |
| `short_url` | `text`, not null, unique index | Generated code or custom alias |
| `long_url` | `text`, not null | Destination URL |
| `created_at` | `timestamptz`, not null, default `now()` | Creation time |
| `expires_at` | `timestamptz`, nullable | Expiration time |

`short_url` stores only the code, not the full URL. The unique index enforces uniqueness and also serves the read lookup. Codes are case-sensitive.

Columns use snake_case, so raw SQL needs no quotes.

SQL migrations are the source of truth for the schema. They run as a separate step before the server starts.

The User entity from the design is not stored in v0, because accounts are out of scope.

## Configuration

`server/src/config.ts` validates the environment with Zod at startup. If a value is missing or invalid, the server does not start.

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `BASE_URL` | Prefix of returned short URLs, for example `http://localhost:8080` |
| `PORT` | Public HTTP port |
| `METRICS_PORT` | Port for `/metrics` |
| `DB_POOL_SIZE` | Maximum number of database connections |
| `SHORT_CODE_LENGTH` | Length of generated codes, default 7 |
| `LOG_LEVEL` | Pino log level |

The client has no environment config.

Environment variables are flat strings. `config.ts` converts them into one typed, nested object, and the rest of the code uses only that object:

```ts
const env = envSchema.parse(process.env);

export const config = {
  http: { port: env.PORT, baseUrl: env.BASE_URL },
  metrics: { port: env.METRICS_PORT },
  db: { url: env.DATABASE_URL, poolSize: env.DB_POOL_SIZE },
  shortCode: { length: env.SHORT_CODE_LENGTH },
  log: { level: env.LOG_LEVEL },
};
```

We use environment variables rather than a JSON file because the database password stays out of git, and load tests can change one value per run without editing files.

**Where values come from**

- **Development:** a local `.env` file, loaded by Node.js itself with `node --env-file=.env src/server.ts`. No `dotenv` package.
- **Docker:** `docker-compose.yml` passes the variables to the container. Values that load tests change are written as `${DB_POOL_SIZE:-10}`, so they can be set per run: `DB_POOL_SIZE=20 docker compose --profile full up -d`.
- **Git:** `.env.example` is committed, `.env` is ignored.

## Observability

The server exposes `/metrics` on a separate port, `METRICS_PORT`, so metrics are not reachable through the public one.

| Metric | Type | Labels | Shows |
| --- | --- | --- | --- |
| `http_request_duration_seconds` | histogram | `method`, `route`, `status` | Requests per second, error rate, p50, p95 and p99 |
| `db_query_duration_seconds` | histogram | `operation`, `result` | Query latency, without waiting for a connection |
| `db_pool_connections` | gauge | `state`: `active`, `idle` | How full the connection pool is |
| `db_pool_waiting_requests` | gauge | | Requests waiting for a database connection |
| `short_code_collisions_total` | counter | | Generated codes that were already taken |
| `nodejs_*`, `process_*` | mixed | | Client defaults: CPU, memory, GC, event loop lag and utilization |

Event loop utilization, query latency and waiting requests together show whether Node.js, the pool or the database is the bottleneck.

The route label is the pattern `/:shortCode`, never the real path. Otherwise each short code would create a new time series. Requests that match no route are labeled `unmatched`.

`postgres_exporter` reports connections, transactions, cache hit rate and waits of PostgreSQL. cAdvisor reports CPU and memory of the containers. It needs access to the Docker socket, so its port is not published.

VictoriaMetrics scrapes all of them every 5 seconds and keeps the data for a year. Grafana loads its data source and dashboard from `monitoring/grafana/`. Dashboard changes made in the UI cannot be saved over the provisioned one: export the JSON and commit it.

Logs are JSON from Pino, written to stdout.

## Environments

- **Development:** the Node.js server and the Vite dev server run directly on the local machine. VictoriaMetrics runs in Docker and scrapes the server through `host.docker.internal`.
- **Load testing:** nginx, the servers, database and monitoring run with Docker Compose inside Docker's local virtual machine, limited to 8 CPUs and 8 GB of memory. Requests are sent from the host machine, so the load generator does not compete with the server for the VM's resources.

Compose services:

- Always: `postgres`, `postgres-exporter`, `cadvisor`, `victoriametrics`, `grafana`. This is all development needs.
- With `--profile full`, for load testing: also `migrate` (runs once, before `server`), `server` and `nginx`.

Both setups share the same database and metrics volumes.

## Implementation sequence

1. Server skeleton: config, Fastify app, `/_health`, logs.
2. PostgreSQL in Compose, first migration, Kysely setup.
3. `POST /urls` with generated codes, then custom aliases and expiration.
4. `GET /:shortCode`.
5. Graceful shutdown.
6. Metrics, VictoriaMetrics and Grafana dashboard.
7. Client UI.
8. Full Docker Compose setup with nginx.
9. Seed script for 10M URLs, baseline load test.
10. Experiments and the v0 report.

## Non-goals

Product scope is in [overview.md](./overview.md#requirements). On the architecture side, v0 also has:

- No cache, message queue or read replicas
- No `node:cluster` or automatic scaling: servers are added by hand
- No cleanup job for expired URLs
- No rate limiting
- No SSR or client-side routing
