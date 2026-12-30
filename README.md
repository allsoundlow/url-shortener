# Bitly (URL shortener)

A URL shortener built step by step: build, load test, find the bottleneck, improve. Runs only locally.

Current version: v0, in progress. See [overview](docs/overview.md) for goals and [architecture](docs/architecture.md) for how it is built.

## Stack

- **Server:** Node.js, TypeScript, Fastify, Zod
- **Database:** PostgreSQL, with Kysely and node-pg-migrate
- **Client (planned):** React, Vite, Tailwind CSS, shadcn/ui
- **Monitoring (planned):** VictoriaMetrics, Grafana

## Prerequisites

- Node.js 26 (`nvm install`, reads `.nvmrc`)
- pnpm 12 (`npm i -g pnpm`)
- Docker with Compose

## Getting started

```sh
pnpm install
docker compose up -d                       # PostgreSQL on port 5433
cp server/.env.example server/.env
cd server
pnpm migrate up                            # create tables
pnpm dev                                   # http://localhost:3000
```

Check that it works: `curl http://localhost:3000/_health`

Metrics: `curl http://localhost:9100/metrics`

## Commands

| Command | Where | What it does |
| --- | --- | --- |
| `pnpm dev` | `server/` | Start the server, restart on changes |
| `pnpm migrate up` | `server/` | Apply migrations |
| `scripts/truncate-db.sh` | `server/` | Delete all rows from the development database |
| `pnpm test` | `server/` | Run tests, needs PostgreSQL running |
| `pnpm test -g "alias"` | `server/` | Run only tests whose name matches |
| `pnpm typecheck` | `server/` | Check types |
| `pnpm lint` | root | Run ESLint |
| `pnpm format` | root | Format with Prettier |
