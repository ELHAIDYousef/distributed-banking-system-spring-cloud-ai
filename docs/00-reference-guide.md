# Reference guide — building a Spring Cloud microservices application

This page is the recipe behind the eBank project. Use it as a checklist for the next application. Details of each part are in the numbered documents.

## Architecture

```mermaid
flowchart TB
    user[Browser / Telegram / Discord]
    fe[frontend-angular :4200]
    kc[keycloak :8180]
    gw[gateway-service :8888]
    bot[ebank-bot :8084]
    cs[customer-service :8081]
    as[account-service :8082]
    cfg[config-service :9999]
    eu[discovery-service :8761]
    cdb[(customer-db :5433)]
    adb[(account-db :5434)]

    user --> fe
    fe -- login --> kc
    fe -- JWT --> gw
    user --> bot
    gw --> cs
    gw --> as
    gw --> bot
    as -- Feign + token --> cs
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

## Build order

| Part | Branch | Goal | Document |
|---|---|---|---|
| 1 | `feature/core-services` | Customer and account services, Eureka, gateway, OpenFeign, Resilience4J | [01](01-core-services.md) |
| 2 | `feature/ai-agent` | MCP servers, Spring AI agent, Telegram, Discord | [02](02-ai-agent.md) |
| 3 | `feature/config-service` | Config Server and `config-repo` | [03](03-config-service.md) |
| 4 | `feature/angular-frontend` | Angular app, streamed chat, gateway CORS | [04](04-angular-frontend.md) |
| 5 | `feature/docker` | Dockerfiles, Compose, deploy script | [05](05-docker.md) |
| 6 | `feature/keycloak-security` | Keycloak, JWT, roles, Angular login | [06](06-security.md) |

Why this order: business services first, because everything depends on them; then the agent; then configuration; the frontend needs the gateway and the chat endpoint; Docker packages a system that already works; security is added last, so that every earlier part can still be tested without tokens.

## Versions

| Item | Version |
|---|---|
| Java | 21 |
| Spring Boot | 4.1.1 |
| Spring Cloud | 2025.1.3 |
| Spring AI | 2.0.x |
| PostgreSQL | 18 |
| Angular | 21.2 |
| Bootstrap, ngx-markdown, angular-oauth2-oidc | 5.3, 21.3, 21.0 |
| Keycloak | 26.8 |
| Node (build) | 24 |

## Ports

| Port | Service |
|---|---|
| 4200 | Angular (nginx in Docker) |
| 5433, 5434 | customer-db, account-db |
| 8081, 8082 | customer-service, account-service |
| 8084 | ebank-bot |
| 8180 | Keycloak (8080 inside the container) |
| 8761 | discovery-service |
| 8888 | gateway-service |
| 9999 | config-service |

## Startup order

| Where | Order |
|---|---|
| Local | databases and Keycloak, discovery, config, customer, account, gateway, ebank-bot, Angular |
| Docker | `./deploy.sh`; Compose enforces databases and Keycloak, discovery, config, customer, account, gateway, ebank-bot, frontend |

## Environment variables

| Variable | Use |
|---|---|
| `CUSTOMER_DB_*`, `ACCOUNT_DB_*` | Database host, port, name, user, password |
| `GROQ_API_KEY`, `TELEGRAM_BOT_TOKEN`, `DISCORD_BOT_TOKEN` | Secrets of `ebank-bot` |
| `KEYCLOAK_ADMIN`, `KEYCLOAK_ADMIN_PASSWORD`, `KEYCLOAK_PORT` | Keycloak admin and host port |
| `CONFIG_SERVER_URL`, `CONFIG_SERVER_PORT`, `CONFIG_REPO` | Config server address, port and folder |
| `EUREKA_URL` | Eureka address used by every client |
| `CUSTOMER_MCP_URL`, `ACCOUNT_MCP_URL` | MCP servers used by the bot |
| `KEYCLOAK_JWK_URI` | Keys used to check tokens |
| `CUSTOMER_WELCOME_MESSAGE`, `CUSTOMER_MAX_PAGE_SIZE`, `CUSTOMER_REGISTRATION_OPEN` | Demo configuration values |

Rule: secrets only in the root `.env` (never committed); every new variable is added to `.env.example`; values in config files are written `${VARIABLE:default}`.

## Working rules used in the project

- Independent Maven project per service, Maven wrapper pinned to 3.9.11.
- Singular package names; controllers and MCP classes only call the service layer.
- One branch per part, small commits with a body, docs written at the end of each part.
- Generated skeleton committed alone first.

## Pitfalls met

| Pitfall | Fix |
|---|---|
| Spring Data REST returns HAL | Map `_embedded` in the Angular service |
| Chat answer chunks lose spaces | Do not strip the space after `data:` |
| `ngx-markdown` and `angular-oauth2-oidc` latest versions need Angular 22 | Use the 21.x versions |
| Root `.gitignore` rule `models/` hid the Angular `models` folder | Add an exception |
| Config refresh endpoint broke the Eureka client | Restart services to apply new values |
| JRE image has no curl | Healthcheck with bash on the TCP port |
| First call through the gateway answers 503 after start | Wait for the load balancer cache |
| Keycloak refuses the realm file | File name must be `<realm>-realm.json` |
| Preflight request answered 401 | Configure CORS in the security chain |
| Customer call from account got 401 | Circuit breaker thread had no security context: wrap its executors |
| Resilience4J keys written with a space (`circuit breaker`) were ignored by Spring | Write `circuitbreaker` and `timelimiter` without a space, also `spring.cloud.openfeign.circuitbreaker.enabled` |
| Login works but every API call is 401 (no Bearer header sent) | `provideHttpClient(withInterceptorsFromDi())`, because the OAuth library uses a class-based interceptor |
| Chat answers fail once after a restart of customer-service | The MCP client session is stale; the client reconnects, so the next question works |
| Port 8080 already used | Keycloak published on 8180 |

## Checklist for the next application

1. Create each module from Initializr; commit the skeleton alone.
2. Business services with service layer, then registry and gateway.
3. Expose features as MCP tools, then add the agent and its channels.
4. Move shared settings to a config repo; keep secrets in `.env`.
5. Build the frontend against the gateway only.
6. Add a Dockerfile per module, a Compose file with healthchecks and ordering, and a deploy script with smoke tests.
7. Add Keycloak last; test 401, 403 and the allowed case with real tokens.
8. Write one document per part, with a diagram, a test table and the problems met.
