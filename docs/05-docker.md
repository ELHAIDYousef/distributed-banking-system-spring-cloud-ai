# Part 5 — Docker for every service

**Branch:** `feature/docker`

The whole system runs with one command: `./deploy.sh`.

## What was built

| Step | Result |
|---|---|
| 5.1 | One `Dockerfile` in each of the six Java modules |
| 5.2 | `frontend-angular`: multi-stage image (node build, nginx serve) |
| 5.3 | `docker-compose.yml` with the full stack, healthchecks and startup order |
| 5.4 | `deploy.sh`: build, start, smoke tests |

## Architecture

```mermaid
flowchart TB
    user[Browser / Telegram / Discord]
    fe[frontend-angular<br/>nginx 4200:80]
    gw[gateway-service :8888]
    bot[ebank-bot :8084]
    cs[customer-service :8081]
    as[account-service :8082]
    cfg[config-service :9999<br/>volume config-repo]
    eu[discovery-service :8761]
    cdb[(customer-db)]
    adb[(account-db)]

    user --> fe
    fe --> gw
    gw --> cs
    gw --> as
    gw --> bot
    bot -- MCP --> cs
    bot -- MCP --> as
    cs --> cdb
    as --> adb
    cs -.-> cfg
    as -.-> cfg
    gw -.-> cfg
    bot -.-> cfg
    cs -.-> eu
    as -.-> eu
    gw -.-> eu
    bot -.-> eu
```

## Images

| Module | Image content |
|---|---|
| Six Java modules | `eclipse-temurin:21-jre`, the jar built on the host (`target/*.jar`), started with `java -jar` |
| `frontend-angular` | Build stage `node:24-alpine`, final stage `nginx:alpine` with `nginx.conf` (fallback to `index.html`) |

The jars are built on the host by `deploy.sh`, so the Dockerfiles stay very small.

## Startup order

The order is enforced with `depends_on` and `condition: service_healthy`.

| Order | Service | Waits for |
|---|---|---|
| 1 | `customer-db`, `account-db`, `discovery-service` | nothing |
| 2 | `config-service` | discovery |
| 3 | `customer-service` | customer-db, discovery, config |
| 4 | `account-service` | account-db, discovery, config, customer-service |
| 5 | `gateway-service` | discovery, config, customer, account |
| 6 | `ebank-bot` | all of the above |
| 7 | `frontend-angular` | ebank-bot |

Healthchecks only test that the TCP port answers. The images have no `curl`, so the check uses bash.

## Environment variables inside Docker

Every host is a variable with a localhost default, so the services still run locally without Docker.

| Variable | Value in Docker |
|---|---|
| `CUSTOMER_DB_HOST`, `ACCOUNT_DB_HOST` | `customer-db`, `account-db` |
| `CUSTOMER_DB_PORT`, `ACCOUNT_DB_PORT` | 5432 (container port) |
| `CONFIG_SERVER_URL` | `http://config-service:9999` |
| `EUREKA_URL` | `http://discovery-service:8761/eureka` |
| `CONFIG_REPO` | `file:/config-repo` (folder mounted as a volume) |
| `CUSTOMER_MCP_URL`, `ACCOUNT_MCP_URL` | `http://customer-service:8081/mcp`, `http://account-service:8082/mcp` |
| Database passwords, `GROQ_API_KEY`, bot tokens | Read from the root `.env` by Compose |

Environment variables of the container win over the values read from `.env` or from the config server, so the localhost values in `.env` are overridden.

## deploy.sh

1. Builds the six jars with the Maven wrapper of each module (tests skipped).
2. Runs `docker compose build`, then `docker compose up -d`.
3. Waits for and tests: Eureka, the config server, `/customers` and `/accounts` through the gateway, the frontend.

## Testing

| Check | Expected |
|---|---|
| `./deploy.sh` | Five lines starting with OK |
| http://localhost:8761 | Four applications: customer, account, gateway, ebank-bot |
| http://localhost:4200 | Angular application working through the gateway |
| `curl "http://localhost:8888/chat?query=List the customers"` | Answer from the agent |
| Telegram and Discord | The bots answer while running in Docker |

## Screenshots

| File | Content |
|---|---|
| `images/05-docker-ps.png` | Output of `docker compose ps` (all healthy) |
| `images/05-eureka-docker.png` | Eureka with the four applications |

![docker compose ps](images/05-docker-ps.png)

![Eureka dashboard](images/05-eureka-docker.png)

## Lessons learned

- Local ports and Docker ports are the same: stop the local services before `./deploy.sh`.
- Right after start, the first `/chat` call through the gateway can answer 503 for a few seconds until the load balancer cache knows `ebank-bot`.
- Port 8080 is used on the development machine by another program; Keycloak (Part 6) must take this into account.
