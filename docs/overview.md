# Bitly (URL shortener) Overview: v0

What we build in v0, why, and what we skip. For how it is built, see [architecture.md](./architecture.md).

## Project goal

We build a URL shortener step by step, using Bitly as the example.

Each version follows the same cycle: build, load test, find the bottleneck. That bottleneck decides what the next version improves.

The project runs only locally, but the code is written to production standards.

## v0 goal

- Build a stable proof of concept that covers the critical functional requirements.
- Load test it, estimate its capacity and find its bottlenecks.

v0 is not optimized: one Node.js process serves all requests, and each of them goes to one database. Its results are the baseline for later versions.

## Requirements

**Functional**

- A user submits a long URL and gets a short URL.
  - Optional: custom alias.
  - Optional: expiration date.
- A user opens a short URL and is redirected to the long URL.

**Non-functional**

- Short URLs are unique.
- Availability is preferred over consistency.
- The system scales to 1B URLs.

The last two are targets for the whole project. v0 has a single server process and a single database, so it does not meet them yet.

**Out of scope**

- Authentication and account management
- Redirect analytics
- Caching and database replication
- Running several server processes: `node:cluster` or load balancing ([when to add it](#when-to-scale-the-server))
- Collecting traces in Uptrace (planned for a later version)

## High-level design

![v0 design](./bitly_v0_design.png)

The image is the initial sketch. Where it differs from [architecture.md](./architecture.md), the architecture document wins.

| Component | Responsibility | Technology |
| --- | --- | --- |
| Client | Web UI to create short URLs | React, Vite |
| Server | Validates input, generates short codes, redirects | Node.js, one process |
| Storage | Stores URLs and guarantees unique short codes | PostgreSQL |

## Key decisions

| Topic | v0 choice | Why |
| --- | --- | --- |
| Short codes | Salted SHA-256, first 7 characters in base62 | About 3.5 trillion combinations, no coordination between server instances |
| Uniqueness | Unique index in PostgreSQL, retry on collision | Concurrent requests can pick the same code, so the database decides |
| Same long URL twice | Two different short URLs | Each can have its own expiration date |
| Redirect | `302`, not `301` | Browsers may cache a `301` and skip our expiration check |
| Scaling | One Node.js process | No evidence yet that Node.js is the bottleneck, and more processes mean more code to maintain |
| Reads | Always go to the database | Gives an honest baseline before adding a cache |

## Load testing and monitoring

Load is generated with `siege`, a CLI tool that can request random URLs from a file. It must run with `--no-follow`, otherwise it follows each redirect and also loads the destination site.

`siege` does not report latency percentiles, so the server exports them as metrics. VictoriaMetrics collects the metrics and Grafana shows them.

We test three scenarios: reads only, writes only, and a mix of 100 reads per 1 write. The table is filled with 1M URLs first. Each one runs with increasing concurrency until latency or errors rise sharply.

Before the baseline, we run the same load against `GET /_health`. This shows the limit of `siege` and Docker networking. Results close to that limit measure the tools, not our system.

For each run we record:

- Requests per second
- Latency: p50, p95, p99
- Error rate
- Short code collisions and retries
- CPU and memory of the server and the database
- Event loop utilization and lag, requests waiting for a database connection

The result of v0 is a short report with the VM size, the maximum stable load, the first bottleneck, the experiment results and the proposed focus for v1.

## When to scale the server

More Node.js processes help only if Node.js itself is the limit. We consider them in a later version if load tests show all of these. The thresholds are rules of thumb:

- Event loop utilization stays above 0.85-0.9.
- The process uses about one full CPU core while other cores are free.
- Event loop lag (p99) grows with load, together with request latency.
- PostgreSQL still has free CPU, and its queries stay fast.
- Requests per second stop growing with concurrency, well below the `GET /_health` limit.

If requests wait for a database connection while the event loop is mostly idle, the bottleneck is the pool or the database, and more processes will not help.

To confirm, compare one process with two, keeping the total number of database connections the same. If throughput grows by about 1.5 times or more, Node.js was the limit. Then try several server containers behind a load balancer first, and `node:cluster` only if that is not enough.

## Experiments

Experiments run after the baseline load test. Each one changes a single setting and is compared with the baseline.

### Hashing in worker threads

- **Question:** does moving hashing out of the main thread improve write throughput?
- **Setup:** the same write test, with hashing done in the main thread and then in a [Piscina](https://github.com/piscinajs/piscina) worker thread pool.
- **Expectation:** no improvement, or slightly worse. Hashing one URL is very cheap, so passing the task to a worker likely costs more than the hash itself.

### Short code length

- **Question:** how do collisions affect write performance?
- **Setup:** the same write test on a table with 1M generated codes, with code lengths of 7 and 4.
- **Expectation:** almost no collisions with 7 characters. With 4 characters, about 7% of inserts collide and need a retry, which adds database load.
