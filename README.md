# Distributed Banking System — Spring Cloud & Spring AI

A microservices banking application built step by step, following Prof. Mohamed YOUSSFI's course series, with **PostgreSQL in Docker** instead of H2.

> New to the project? Start with the [reference guide](docs/00-reference-guide.md).

## Architecture

```mermaid
flowchart TB
    client[Client: Browser / Postman / Swagger]
    chat[Chat clients: REST / Telegram / Discord]
    gateway[gateway-service :8888]
    discovery[discovery-service :8761<br/>Eureka]
    config[config-service :9999<br/>Config Server]
    customer[customer-service :8081<br/>+ MCP server]
    account[account-service :8082<br/>+ MCP server]
    bot[ebank-bot :8084<br/>Spring AI agent + MCP client]
    llm[LLM provider<br/>Groq / OpenAI]
    cdb[(customer-db<br/>PostgreSQL :5433)]
    adb[(account-db<br/>PostgreSQL :5434)]

    client --> gateway
    gateway -- lb:// --> customer
    gateway -- lb:// --> account
    account -- OpenFeign + Resilience4J --> customer
    chat --> bot
    bot <--> llm
    bot -- MCP --> customer
    bot -- MCP --> account
    customer --> cdb
    account --> adb
    customer -. register .-> discovery
    account -. register .-> discovery
    gateway -. register / lookup .-> discovery
    bot -. register .-> discovery
    customer -. config .-> config
    account -. config .-> config
    gateway -. config .-> config
    bot -. config .-> config
```

## Services

| Service | Port | Role |
|---|---|---|
| `discovery-service` | 8761 | Eureka service registry |
| `config-service` | 9999 | Spring Cloud Config Server, reads `config-repo/` |
| `keycloak` | 8180 | Identity provider (realm `ebank-realm`), started by Docker Compose |
| `gateway-service` | 8888 | Single entry point, routes requests to services |
| `customer-service` | 8081 | Customers (Spring Data REST) + MCP server |
| `account-service` | 8082 | Bank accounts, enriched with customer data via OpenFeign + MCP server |
| `frontend-angular` | 4200 | Angular 21 web application (customers, accounts, AI chat) |
| `ebank-bot` | 8084 | AI agent (Spring AI + MCP client) for REST, Telegram and Discord |
| `customer-db` | 5433 | PostgreSQL for customer-service |
| `account-db` | 5434 | PostgreSQL for account-service |

## Tech stack

| Area | Technology |
|---|---|
| Language | Java 21 |
| Framework | Spring Boot 4.1.1, Spring Cloud 2025.1.3 |
| Persistence | Spring Data JPA, Spring Data REST, PostgreSQL 18 |
| Communication | OpenFeign, Spring Cloud LoadBalancer |
| Resilience | Resilience4J (circuit breaker) |
| Discovery / Routing / Config | Eureka, Spring Cloud Gateway (WebFlux), Spring Cloud Config |
| AI | Spring AI 2.0, MCP (Streamable HTTP), Groq (OpenAI-compatible API) |
| Chat channels | TelegramBots 10, JDA 6 (Discord) |
| Docs / Tests | springdoc OpenAPI (Swagger UI), Postman, MCP Inspector |
| Infrastructure | Docker Compose |
| Test data | Datafaker |

## Getting started

### Prerequisites

- JDK 21
- Docker and Docker Compose
- IntelliJ IDEA (or any IDE) — Maven wrapper included in each module

### 1. Environment variables

Copy `.env.example` to `.env` at the project root, then set real values: database passwords, `GROQ_API_KEY`, `TELEGRAM_BOT_TOKEN`, `DISCORD_BOT_TOKEN`. `.env` is ignored by Git.

### 2. Start the databases

For local development start only the infrastructure: `docker compose up -d customer-db account-db keycloak`, and wait until the containers are `healthy`. (`docker compose up -d` without names starts the whole stack, see the Docker section.) Sign in to the application with `user1` or `admin1` (passwords in [docs/06-security.md](docs/06-security.md) context: demo users of `keycloak/ebank-realm.json`).

### 3. Start the services (in this order)

1. `discovery-service`
2. `config-service` — start it from the `config-service/` folder
3. `customer-service`
4. `account-service`
5. `gateway-service`
6. `ebank-bot` — last, because it connects to the MCP servers at startup
7. `frontend-angular` — in its folder run `npm install` then `npm start`, open http://localhost:4200

### Run everything with Docker

Stop the local services, then run `./deploy.sh` from the project root. It builds the jars and the images, starts the whole stack in the right order and runs smoke tests. The application is then on http://localhost:4200. See [docs/05-docker.md](docs/05-docker.md).

### 4. Check

| URL | Expected |
|---|---|
| http://localhost:8761 | Eureka dashboard with the registered services |
| http://localhost:9999/customer-service/default | Configuration served by the Config Server |
| http://localhost:8081/customerConfig | Demo values loaded from `config-repo` |
| http://localhost:8888/customers | Customers through the gateway |
| http://localhost:8888/accounts | Accounts with their customer |
| http://localhost:8888/customer-service/customers | Same, using the service name |
| http://localhost:8081/swagger-ui.html | Customer API documentation |
| http://localhost:8082/swagger-ui.html | Account API documentation |
| http://localhost:8084/chat?query=List%20the%20customers | AI agent answer using the MCP tools |

A Postman collection is available in [`postman/`](postman/ebank.postman_collection.json).

## Project parts

| # | Branch | Content | Doc |
|---|---|---|---|
| 1 | `feature/core-services` | Customer & Account services, OpenFeign, Resilience4J, Eureka, Gateway, Swagger, Postman | [docs/01-core-services.md](docs/01-core-services.md) |
| 2 | `feature/ai-agent` | MCP servers, Spring AI agent with memory, REST / Telegram / Discord bots | [docs/02-ai-agent.md](docs/02-ai-agent.md) |
| 3 | `feature/config-service` | Spring Cloud Config Server, `config-repo`, config clients, `CustomerConfigParams` demo | [docs/03-config-service.md](docs/03-config-service.md) |
| 4 | `feature/angular-frontend` | Streamed chat endpoint, gateway chat route + CORS, Angular 21 app (customers, accounts, AI chat) | [docs/04-angular-frontend.md](docs/04-angular-frontend.md) |
| 5 | `feature/docker` | Dockerfiles, nginx image for the frontend, full Docker Compose stack, deploy script | [docs/05-docker.md](docs/05-docker.md) |
| 6 | `feature/keycloak-security` | Keycloak realm, JWT on gateway and services, roles, token relay, Angular login | [docs/06-security.md](docs/06-security.md) |
| 3 | _next_ | Angular frontend | _coming next_ |

## Commit convention

[Conventional Commits](https://www.conventionalcommits.org): `type(scope): summary`, with a body explaining what and why.

Types used: `feat`, `fix`, `refactor`, `chore`, `build`, `docs`.

## Author

**Yousef ELHAID** — Software Engineering student (GLSID), ENSET Mohammedia
