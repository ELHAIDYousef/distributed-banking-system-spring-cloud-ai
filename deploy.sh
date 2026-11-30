#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

MODULES="discovery-service config-service customer-service account-service gateway-service ebank-bot"

for m in $MODULES; do
  echo "== build $m"
  ./"$m"/mvnw -q -f "$m/pom.xml" -DskipTests package
done

echo "== docker compose build"
docker compose build

echo "== docker compose up"
docker compose up -d

wait_for() {
  local name="$1" url="$2"
  for _ in $(seq 1 60); do
    if curl -fs -o /dev/null "$url"; then echo "OK   $name"; return 0; fi
    sleep 5
  done
  echo "FAIL $name ($url)"; return 1
}

echo "== smoke tests"
wait_for "eureka"    "http://localhost:8761"
wait_for "config"    "http://localhost:9999/customer-service/default"
wait_for "customers" "http://localhost:8888/customers"
wait_for "accounts"  "http://localhost:8888/accounts"
wait_for "frontend"  "http://localhost:4200"
echo "Stack is up. Chat check: curl 'http://localhost:8888/chat?query=List%20the%20customers'"
