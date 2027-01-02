# Bitly (URL shortener)

A URL shortener built step by step: build, load test, find the bottleneck, improve. Runs only locally.

Current version: v0, in progress. See [overview](docs/overview.md) for goals and [architecture](docs/architecture.md) for how it is built.

## Stack

- **Server:** Node.js, TypeScript, Fastify, Zod
- **Database:** PostgreSQL, with Kysely and node-pg-migrate
- **Client:** React, Vite, Tailwind CSS, shadcn/ui
- **Monitoring:** VictoriaMetrics, Grafana

## Prerequisites

- Node.js 26 (`nvm install`, reads `.nvmrc`)
- pnpm 12 (`npm i -g pnpm`)
- Docker with Compose

Running everything in Docker needs only Docker.

## Run everything in Docker

```sh
docker compose --profile full up -d --build
```

UI: <http://localhost:8080>. Short links use the same address: `http://localhost:8080/<code>`. Migrations run before the server starts.

Run several servers behind nginx: `docker compose --profile full up -d --no-recreate --scale server=3`.

Override settings per run: `DB_POOL_SIZE=20 docker compose --profile full up -d`. Also `SHORT_CODE_LENGTH` and `LOG_LEVEL`.

## Development

The server and the UI run on the host, PostgreSQL and monitoring in Docker. Both setups share one database and can run at the same time.

```sh
pnpm install
docker compose up -d                       # PostgreSQL, VictoriaMetrics, Grafana
cp server/.env.example server/.env
cd server
pnpm migrate up                            # create tables
pnpm dev                                   # http://localhost:3000
```

In a second terminal:

```sh
cd client
pnpm dev                                   # http://localhost:5173
```

Check that it works: `curl http://localhost:3000/_health`

Metrics: `curl http://localhost:9100/metrics`

Dashboard: <http://localhost:3001/d/bitly-server>, no login. VictoriaMetrics UI: <http://localhost:8428/vmui>

## Commands

| Command | Where | What it does |
| --- | --- | --- |
| `pnpm dev` | `server/` | Start the server, restart on changes |
| `pnpm migrate up` | `server/` | Apply migrations |
| `scripts/truncate-db.sh` | `server/` | Rebuild the development database: drop everything, run all migrations, add 10 demo URLs |
| `pnpm test` | `server/` | Run tests, needs PostgreSQL running |
| `pnpm test -g "alias"` | `server/` | Run only tests whose name matches |
| `pnpm dev` | `client/` | Start the UI, needs the server running |
| `pnpm build` | `client/` | Build the UI into `dist/` |
| `pnpm typecheck` | `server/`, `client/` | Check types |
| `pnpm lint` | root | Run ESLint |
| `pnpm format` | root | Format with Prettier |
