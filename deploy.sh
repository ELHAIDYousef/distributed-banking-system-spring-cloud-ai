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

TOKEN=""
get_token() {
  TOKEN=$(curl -fs "http://localhost:${KEYCLOAK_PORT:-8180}/realms/ebank-realm/protocol/openid-connect/token" \
    -d grant_type=password -d client_id=ebank-frontend -d username=user1 -d password=user123 \
    | sed -n 's/.*"access_token":"\([^"]*\)".*/\1/p')
}

wait_for() {
  local name="$1" url="$2"
  for _ in $(seq 1 60); do
    if curl -fs -o /dev/null -H "Authorization: Bearer $TOKEN" "$url"; then echo "OK   $name"; return 0; fi
    sleep 5
  done
  echo "FAIL $name ($url)"; return 1
}

echo "== smoke tests"
for _ in $(seq 1 30); do get_token; [ -n "$TOKEN" ] && break; sleep 5; done
[ -n "$TOKEN" ] || { echo "FAIL keycloak token"; exit 1; }
echo "OK   keycloak token (user1)"
wait_for "eureka"    "http://localhost:8761"
wait_for "config"    "http://localhost:9999/customer-service/default"
wait_for "customers" "http://localhost:8888/customers"
wait_for "accounts"  "http://localhost:8888/accounts"
wait_for "frontend"  "http://localhost:4200"
UNAUTH=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8888/customers)
[ "$UNAUTH" = "401" ] && echo "OK   gateway rejects calls without token (401)" || { echo "FAIL expected 401, got $UNAUTH"; exit 1; }
echo "Stack is up. Open http://localhost:4200 (user1 / admin1, see docs/06-security.md)"
