# Part 6 — Keycloak security

**Branch:** `feature/keycloak-security`

Users log in with Keycloak. The gateway and the two business services check the JWT access token on every call.

## What was built

| Step | Result |
|---|---|
| 6.1 | Keycloak 26.8 in Docker Compose, realm `ebank-realm` imported at startup |
| 6.2 | `gateway-service` is an OAuth2 resource server (JWT required) |
| 6.3 | `customer-service` and `account-service` are resource servers too, with roles; OpenFeign relays the user token |
| 6.4 | Angular login (authorization code + PKCE), bearer token on every call, user name and logout |

## Login flow

```mermaid
sequenceDiagram
    participant B as Angular (browser)
    participant K as Keycloak :8180
    participant G as gateway-service
    participant C as customer-service
    participant A as account-service

    B->>K: Login (code flow + PKCE)
    K-->>B: Access token (JWT with realm roles)
    B->>G: GET /accounts + Bearer token
    G->>G: Check the signature with the Keycloak keys
    G->>A: Forward the request with the token
    A->>A: Check token and role (USER or ADMIN)
    A->>C: OpenFeign call with the same token
    C->>C: Check token and role
    C-->>A: Customer
    A-->>G: Account with customer
    G-->>B: Answer
```

## Keycloak

| Item | Value |
|---|---|
| Image | `quay.io/keycloak/keycloak:26.8`, command `start-dev --import-realm` |
| Host port | 8180 (variable `KEYCLOAK_PORT`); 8080 is used by another program on the development machine |
| Admin | `KEYCLOAK_ADMIN` and `KEYCLOAK_ADMIN_PASSWORD` from `.env` (defaults exist for development only) |
| Realm | `ebank-realm`, imported from `keycloak/ebank-realm.json` (mounted as `ebank-realm-realm.json`, Keycloak requires the realm name in the file name) |
| Client | `ebank-frontend`, public, code flow with PKCE (S256), redirect `http://localhost:4200/*`; direct access grants are on for testing with curl only |
| Roles | `USER`, `ADMIN` |

Demo users (development only, they are in the realm file):

| User | Roles |
|---|---|
| `user1` | `USER` |
| `admin1` | `ADMIN`, `USER` |

Their passwords are written in `output.txt`.

## What is protected

| Where | Rule |
|---|---|
| `gateway-service` | Every route needs a valid token. Public: preflight requests and `/actuator/health` |
| `customer-service` `/customers/**` | GET: `USER` or `ADMIN`. POST, PUT, PATCH, DELETE: `ADMIN` |
| `account-service` `/accounts/**` | GET: `USER` or `ADMIN`. Other methods: `ADMIN` |
| Other paths of these services | Any valid token |
| Open on purpose | `/mcp`, `/actuator/health`, Swagger UI and `/v3/api-docs` |

The services check the token themselves (zero trust): calling port 8081 or 8082 directly without a token gives 401.

Token checks use the Keycloak public keys (`jwk-set-uri`, variable `KEYCLOAK_JWK_URI`, set in `config-repo/application.yaml`). In Docker the keys are read from `keycloak:8080`, while the browser gets tokens from `localhost:8180`. Because of this the issuer claim is not compared; only the signature and the expiry are checked. A stricter setup would fix the Keycloak host name.

Roles come from the `realm_access.roles` claim and become `ROLE_USER` and `ROLE_ADMIN`.

## Token relay with OpenFeign

`account-service` calls `customer-service` with OpenFeign. A request interceptor copies the user token into the call. The Resilience4J circuit breaker runs the call in another thread, where the security context is empty, so the circuit breaker executors are wrapped to carry the security context. Without this the customer call answered 401 and the fallback "Not available" was returned.

## MCP and the bots

`/mcp` is open on `customer-service` and `account-service`, and the gateway has no route to it. Only the containers on the Docker network reach it, and `ebank-bot` calls it directly. This is a choice made to keep the bots simple. Risks:

- Anyone who can reach port 8081 or 8082 (for example, on the host, as ports are published) can call the tools without a token.
- Calls from the MCP tools to `customer-service` through OpenFeign have no user token, so a customer name read this way can be "Not available".
- `ebank-bot` itself (port 8084) has no security. The gateway route `/chat` needs a token, but port 8084 does not.

A full solution gives the bot its own client in Keycloak (client credentials), sends its token to the MCP servers and does not publish the service ports.

## Angular

| Item | Choice |
|---|---|
| Library | `angular-oauth2-oidc` 21 (Keycloak-specific libraries were not used) |
| Login | At startup, `AuthService` loads the discovery document and redirects to Keycloak if needed |
| Token | Added to every call to the gateway; added by hand to the chat stream, which uses `fetch` |
| UI | User name and logout in the navbar; the add-customer form is shown to `ADMIN` only |

## Testing

| Check | Expected |
|---|---|
| Call `/customers` through the gateway without a token | 401 |
| Same call with the token of `user1` | 200 |
| `user1` creates a customer | 403 |
| `admin1` creates a customer | 201 |
| Port 8081 or 8082 without a token | 401 |
| Accounts through the gateway with a user token | Customer names are filled (token relay) |
| Angular on port 4200 | Redirect to Keycloak, then the app shows the user name; Logout returns to the login page |
| `./deploy.sh` | All checks OK, including the 401 check |

## Screenshots

| File | Content |
|---|---|
| `images/06-keycloak-login.png` | Keycloak login page |
| `images/06-user-view.png` | App logged in as `user1` (no add form) |
| `images/06-admin-view.png` | App logged in as `admin1` (add form visible) |
| `images/06-circuit-breaker.png` | Accounts page while `customer-service` is stopped: customers show Not available |

![Keycloak login page](images/06-keycloak-login.png)

![Customers page as user1](images/06-user-view.png)

![Customers page as admin1](images/06-admin-view.png)

![Accounts page with the circuit breaker fallback](images/06-circuit-breaker.png)

## Lessons learned

- The realm file name must contain the realm name (`ebank-realm-realm.json`), or Keycloak refuses to start.
- Spring Security answers 401 on a preflight request unless CORS is configured inside the security chain, so the gateway CORS moved there.
- The security context is lost in the circuit breaker thread: this is the reason for the wrapped executors.
- The Angular login was verified in a real browser (Playwright): login, token on every call, roles, logout.
- `angular-oauth2-oidc` adds the token with a class-based HTTP interceptor. It is ignored unless the HTTP client is created with `withInterceptorsFromDi()`. Without it the app logged in fine but every API call went out without a token and got 401, although the backend was correct.
