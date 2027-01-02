# v0 report: where is the bottleneck?

**With one server, Node.js is the bottleneck. With two or more, it is PostgreSQL.**

## Setup

```mermaid
flowchart LR
    siege[siege<br/>102 users] --> nginx[nginx<br/>round robin]
    nginx --> n1[Node.js 1] & n2[Node.js 2] & n3[Node.js 3]
    n1 & n2 & n3 -->|20 connections each| db[(PostgreSQL<br/>2 cores, 10M URLs)]
```

100 reads per 1 write. The load runs without a break while we add a second and a third server, one every 90 seconds:

```sh
DB_POOL_SIZE=20 docker compose --profile full up -d --no-recreate --scale server=2
```

The load is not fixed: users send the next request as soon as they get a reply, so two servers share more requests, not the same number.

Everything runs on one laptop, in a Docker VM with 8 CPUs and 8 GB of memory.

## Result

![Grafana: 1, 2 and 3 Node.js servers](./v0-bottleneck.png)

| Node.js servers | Requests per second | Event loop utilization | PostgreSQL CPU | Query time p95 | Connections in use | Requests waiting for a connection | Bottleneck |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 8.4K | **98%** | 60% | 4.8 ms | 20 | 43 | Node.js |
| 2 | 12.1K | 84% | **88%** | 8.8 ms | 37 | 31 | PostgreSQL |
| 3 | 10.7K | 72% | **85%** | 16.8 ms | 50 | 22 | PostgreSQL |

Averages of two runs, the first is shown above. None of the 5.5M requests failed.

- **1 server:** Node.js is full, PostgreSQL has room.
- **2 servers:** about 45% more requests, not 100%. PostgreSQL is almost full.
- **3 servers:** no more requests, only slower queries. Node.js waits for PostgreSQL.

3 servers use more connections and fewer requests wait for one, but requests per second don't grow. Connections are not the limit.

## Next: cache reads in v1

Adding servers stops helping once PostgreSQL is full. About 99% of requests are reads, and the long URL behind a short code never changes, so most reads do not need the database.

**What v1 should show:** with a cache, PostgreSQL CPU drops, and adding servers raises requests per second again.
