# Part 3 — Config Service

**Branch:** `feature/config-service`

Adds a **Spring Cloud Config Server** so that shared settings live in one place (`config-repo/`) instead of being copied in every service.

## What was built

| Step | Result |
|---|---|
| 3.1 | New module `config-service` (Spring Boot 4.1.1, Config Server, Actuator) |
| 3.2 | Config Server on port 9999, native profile, reads the folder `config-repo/` |
| 3.3 | Clients enabled in `customer-service`, `account-service`, `gateway-service`, `ebank-bot` |
| 3.4 | Demo: `CustomerConfigParams` in `customer-service`, shown by `GET /customerConfig` |

## Architecture

```mermaid
flowchart LR
    repo[(config-repo/<br/>YAML files)]
    config[config-service :9999<br/>native profile]
    discovery[discovery-service :8761]
    customer[customer-service :8081]
    account[account-service :8082]
    gateway[gateway-service :8888]
    bot[ebank-bot :8084]

    repo --> config
    customer -- fetch at startup --> config
    account -- fetch at startup --> config
    gateway -- fetch at startup --> config
    bot -- fetch at startup --> config
    customer -. register .-> discovery
    account -. register .-> discovery
    gateway -. register .-> discovery
```

## The config repo

The folder `config-repo/` is inside this repository (no nested Git). The server looks it up by the application name of each client.

| File | Applies to | Content |
|---|---|---|
| `application.yaml` | every service | Eureka service URL and `prefer-ip-address`, Actuator exposure |
| `customer-service.yaml` | `customer-service` | MCP server settings, `customer.config.*` demo values |
| `account-service.yaml` | `account-service` | MCP server settings, Resilience4J settings |
| `ebank-bot.yaml` | `ebank-bot` | URLs of the two MCP servers |

Rules used:

- Every value that may change by environment is written as `${VARIABLE:default}`, so an environment variable still wins (needed later in Docker).
- Secrets (database passwords, API keys, bot tokens) are **not** in `config-repo`. They stay in the root `.env`.
- Ports and datasource settings stay in each service, so a service still starts on the right port if the config server is down.

## Config Server

| Item | Value |
|---|---|
| Module | `config-service` |
| Port | 9999 (variable `CONFIG_SERVER_PORT`) |
| Annotation | `@EnableConfigServer` on `ConfigServiceApplication` |
| Profile | `spring.profiles.active=native` |
| Location | `spring.cloud.config.server.native.search-locations`, default `file:../config-repo`, overridden by `CONFIG_REPO` |

The path `../config-repo` is relative to the module folder, so start the server from `config-service/`.

## Config clients

Each client imports the server as an **optional** config data source, using `CONFIG_SERVER_URL` (default `http://localhost:9999`), and has `spring.cloud.config.enabled=true`. `gateway-service` and `ebank-bot` received the `spring-cloud-starter-config` dependency for this part.

Because the import is optional, a service still starts without the config server, but it then misses the values from `config-repo`.

## Demo: CustomerConfigParams

| Class | Package | Role |
|---|---|---|
| `CustomerConfigParams` | `config` | `@ConfigurationProperties` with prefix `customer.config` (welcome message, max page size, registration open) |
| `CustomerConfigController` | `web` | `GET /customerConfig` returns the bound values |

To see a change: edit `customer.config.welcome-message` in `config-repo/customer-service.yaml`, restart `customer-service`, call `GET http://localhost:8081/customerConfig`.

## Startup order

1. Databases (`docker compose up -d`)
2. `discovery-service`
3. `config-service`
4. `customer-service`
5. `account-service`
6. `gateway-service`
7. `ebank-bot`

## Testing

| Check | Expected |
|---|---|
| `GET http://localhost:9999/customer-service/default` | JSON with the property sources `customer-service.yaml` and `application.yaml` |
| `GET http://localhost:8081/customerConfig` | The three `customer.config` values |
| Change the welcome message, restart `customer-service`, call again | The new message |
| Gateway `/customers`, `/accounts` and `ebank-bot` `/chat` | Same answers as before this part |

## Screenshots

| File | Content |
|---|---|
| `images/03-config-server-customer.png` | Browser on `http://localhost:9999/customer-service/default` |
| `images/03-customer-config.png` | Browser on `http://localhost:8081/customerConfig` |

![Config server answer for customer-service](images/03-config-server-customer.png)

![Result of the customerConfig endpoint](images/03-customer-config.png)

## Lessons learned

- `/actuator/refresh` was tried and **not kept**: refreshing the Eureka client bean failed with a `NullPointerException` in the Eureka client, so a restart is the way to apply new values.
- With the `native` profile the search location is relative to the working directory, so the start folder matters.
- The Resilience4J keys moved to `config-repo` were copied as they were. The original file wrote `circuit breaker` and `time limiter` with a space, which Spring does not read as `circuitbreaker` and `timelimiter`. This was fixed later: the keys are now `circuitbreaker` and `timelimiter`, and `spring.cloud.openfeign.circuitbreaker.enabled` too.
