# Part 4 — Angular Frontend

**Branch:** `feature/angular-frontend`

A web application for the bank: customers, accounts and the AI chat. Every call goes through the gateway on port 8888.

## What was built

| Step | Result |
|---|---|
| 4.1 | `ebank-bot`: streamed answer on `GET /chatStream` |
| 4.2 | `gateway-service`: routes `/chat/**` and `/chatStream/**`, CORS for `http://localhost:4200` |
| 4.3 | Angular 21 application `frontend-angular` with Bootstrap 5, bootstrap-icons, ngx-markdown |
| 4.4 | Customers page: list, search, add |
| 4.5 | Accounts page: list with customer name, details page |
| 4.6 | Chat page: streamed markdown answer, one conversation per browser tab |

## Architecture

```mermaid
flowchart LR
    browser[Angular app :4200]
    gateway[gateway-service :8888<br/>CORS for :4200]
    customer[customer-service :8081]
    account[account-service :8082]
    bot[ebank-bot :8084]

    browser -- /customers --> gateway
    browser -- /accounts --> gateway
    browser -- /chatStream SSE --> gateway
    gateway --> customer
    gateway --> account
    gateway --> bot
```

## Versions

| Library | Version |
|---|---|
| Angular | 21.2 |
| Bootstrap / bootstrap-icons | 5.3 / 1.13 |
| ngx-markdown / marked | 21.3 / 18 |
| Node / npm used | 24 / 11 |

## Project layout

`frontend-angular` is not a Maven module. It is at the root of the repository.

| Folder | Content |
|---|---|
| `src/environments` | `environment.ts` with the gateway base URL |
| `src/app/models` | Interfaces: customer, account, chat message |
| `src/app/services` | `CustomerService`, `AccountService`, `ChatService` |
| `src/app/navbar`, `customers`, `accounts`, `chat` | Standalone components |

Angular choices: standalone components, `inject()`, signals, `provideHttpClient`, `withComponentInputBinding` for the route parameter.

## Pages

| Route | Page |
|---|---|
| `/customers` | Table, search box, form to add a customer |
| `/accounts` | Table with the customer name and balance, link to details |
| `/accounts/:id` | Details of one account |
| `/chat` | Question box and the streamed answer |

Spring Data REST answers in HAL: the customer list is in `_embedded.customers`, and `CustomerService` maps it to a plain array.

## Streaming chat

`ebank-bot` returns a `Flux<String>` on `/chatStream` with the media type for server-sent events. `ChatService` reads the response with the Fetch API, cuts it into events at each blank line and joins the `data:` lines. Spring writes `data:` directly followed by the text, so a space at the start of a chunk is part of the answer and must not be removed. The conversation id is stored in `sessionStorage`, so two tabs have two separate memories.

## Run

1. Start the databases and the services as in the README (including `ebank-bot`).
2. In `frontend-angular`: `npm install`, then `npm start`.
3. Open http://localhost:4200.

## Testing

| Check | Expected |
|---|---|
| `npx ng build` | Build succeeds |
| Customers page | Ten customers; search filters; adding a customer shows it in the list |
| Accounts page | Accounts with customer names; Details opens one account |
| Chat page | Ask "List the customers": the answer appears progressively, formatted |
| Browser network tab | Calls go to port 8888 only, no CORS error |

## Screenshots

| File | Content |
|---|---|
| `images/04-customers.png` | Customers page |
| `images/04-accounts.png` | Accounts page |
| `images/04-chat.png` | Chat page with an answer |

![Customers page](images/04-customers.png)

![Accounts page](images/04-accounts.png)

![AI chat page](images/04-chat.png)

## Lessons learned

- `ngx-markdown` 22 needs Angular 22, so version 21.3 is used.
- The root `.gitignore` rule `models/` (for local AI models) also hid `src/app/models`; an exception was added.
- Initial bundle is above the default 500 kB budget because of Bootstrap and markdown; the budget was raised to 1 MB.
