#!/bin/sh
# Runs one scenario at increasing concurrency and prints a CSV row per level.
# Usage: run.sh health|reads|writes|mix [concurrency...]
# WARMUP and DURATION are in seconds. Run seed.sh first.
set -eu

cd "$(dirname "$0")"

scenario=$1
shift
[ $# -gt 0 ] || set -- 1 10 25 50 100 200
warmup=${WARMUP:-15}
duration=${DURATION:-45}
rows=$(cat data/rows)

psql() {
  docker compose exec -T postgres psql -U bitly -d bitly -q -v ON_ERROR_STOP=1 "$@"
}

load() {
  siege -R siegerc --quiet --benchmark --internet --json-output --no-follow \
    -T application/json -f "data/$scenario.txt" -c "$1" -t "${2}S" 2>/dev/null
}

# Value of a query over the measured time. $w in the query is that time as a range.
metric() {
  curl -sG http://127.0.0.1:8428/api/v1/query -d nocache=1 -d latency_offset=1s \
    -d "time=$end" --data-urlencode "query=$1" |
    jq -r '.data.result[0].value[1] // "0" | tonumber | . * 1000 | round / 1000'
}

# Every scenario starts with the same rows: remove what earlier runs added.
psql -c "DELETE FROM urls WHERE id > $rows" -c 'VACUUM ANALYZE urls' -c 'CHECKPOINT'

w="${duration}s"
# Compose servers only: an idle `pnpm dev` is scraped too and would lower the averages.
servers="job='server',instance!='host.docker.internal:9100'"
http='http_request_duration_seconds'
query='db_query_duration_seconds'

echo 'concurrency,siege_rps,siege_failed,siege_avg_ms,p50_ms,p95_ms,p99_ms,errors_5xx,query_p95_ms,elu,loop_lag_p99_ms,server_cpu,server_mem_mb,pool_waiting,pg_cpu,pg_mem_mb,collisions'
for c in "$@"; do
  load "$c" "$warmup" > /dev/null
  start=$(date +%s)
  result=$(load "$c" "$duration")
  end=$(date +%s)
  if [ $((end - start)) -gt $((duration + 5)) ]; then
    echo "Stopped: level $c took $((end - start))s instead of ${duration}s. Did the machine sleep?" >&2
    exit 1
  fi
  # Wait for the last scrape (every 5 seconds).
  sleep 7

  echo "$result" | jq -r --arg c "$c" '[$c, .transaction_rate, .failed_transactions,
    (.concurrency / .transaction_rate * 1000 * 100 | round / 100)] | join(",")' | tr '\n' ','
  for q in \
    "1000 * histogram_quantile(0.5, sum by (le) (increase(${http}_bucket[$w])))" \
    "1000 * histogram_quantile(0.95, sum by (le) (increase(${http}_bucket[$w])))" \
    "1000 * histogram_quantile(0.99, sum by (le) (increase(${http}_bucket[$w])))" \
    "sum(increase(${http}_count{status=~'5..'}[$w]))" \
    "1000 * histogram_quantile(0.95, sum by (le) (increase(${query}_bucket[$w])))" \
    "sum(increase(nodejs_eventloop_utilization_summary_sum{$servers}[$w])) / sum(increase(nodejs_eventloop_utilization_summary_count{$servers}[$w]))" \
    "1000 * max(max_over_time(nodejs_eventloop_lag_p99_seconds{$servers}[$w]))" \
    "sum(rate(process_cpu_seconds_total{$servers}[$w]))" \
    "max(max_over_time(process_resident_memory_bytes{$servers}[$w])) / 1048576" \
    "sum(avg_over_time(db_pool_waiting_requests[$w]))" \
    "sum(rate(container_cpu_usage_seconds_total{name='bitly-postgres-1'}[$w]))" \
    "max(max_over_time(container_memory_working_set_bytes{name='bitly-postgres-1'}[$w])) / 1048576" \
    "sum(increase(short_code_collisions_total[$w]))"
  do
    metric "$q" | tr '\n' ','
  done
  echo
done | sed -u 's/,$//'
