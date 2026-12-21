# Paidly

**An AI-assisted invoicing and collections app for freelancers and small businesses, built on the PayPal Invoicing API.**

Describe a job in plain words, review the AI-drafted invoice, approve it, and Paidly sends it through PayPal, tracks payment in real time, and drafts polite reminders when invoices go overdue. Nothing is ever sent without your approval.

> **Sandbox only.** Paidly runs entirely on the **PayPal Sandbox**. No real money moves, and it should not be used with live PayPal credentials. It is a portfolio and learning project.

- **Live demo:** https://paidly.amarbholwankar19.workers.dev
- **API:** `https://paidly-8n83.onrender.com` (free tier: the first request after idle can take about a minute)
- **Repo:** [github.com/amar123s/Paidly](https://github.com/amar123s/Paidly)

---

## Table of contents

- [Features](#features)
- [How it works](#how-it-works)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Design decisions](#design-decisions)
- [Project structure](#project-structure)
- [API overview](#api-overview)
- [Run it locally](#run-it-locally)
- [Environment variables](#environment-variables)
- [Testing](#testing)
- [Deployment](#deployment)
- [Limitations](#limitations)
- [License](#license)

---

## Features

- **AI invoice drafting.** Paste rough notes such as "Designed a logo for Ravi, $250, due in 2 weeks" and get a structured draft. The form stays editable, and you can also fill it in by hand.
- **Human approval.** Invoices are saved as drafts first. Nothing reaches PayPal until you approve.
- **PayPal Invoicing.** Approved invoices are created and sent through the PayPal Invoicing API.
- **Automatic payment tracking.** PayPal webhooks mark invoices as paid or cancelled, with signature verification and duplicate-event protection.
- **Overdue reminder agent.** A daily job finds overdue invoices, and the AI drafts a reminder whose tone depends on how late the payment is. You approve or reject each one in the Inbox.
- **Cancel or delete.** Drafts can be deleted, and sent invoices can be cancelled through PayPal. Paid invoices are locked.
- **Dashboard and clients.** Collected, outstanding and overdue totals, plus a clients view showing what each client has paid and how long they take.
- **Accounts.** Register and log in with JWT authentication. Every user sees only their own data.

## How it works

1. You describe the job, and the AI returns a structured, validated draft.
2. You review and save it as a **DRAFT**.
3. You click **Approve**, and the API puts a job on a Redis queue.
4. A background worker creates and sends the invoice through PayPal (**SENT**).
5. The client pays in PayPal, which calls the webhook, and the invoice becomes **PAID**.
6. If it goes overdue, a scheduled worker drafts a reminder and waits for your approval in the **Inbox**.

## Architecture

```mermaid
flowchart LR
    UI[React dashboard] --> API[Express API]
    API --> DB[(MongoDB Atlas)]
    API --> Q[(Redis + BullMQ)]
    Q --> W[Workers]
    W --> PP[PayPal Sandbox API]
    W --> AI[Gemini API]
    API --> AI
    PP -- webhooks --> API
```

The API stays fast because slow or failure-prone work (PayPal calls, scheduled scans) runs in workers behind a queue.

## Tech stack

| Area | Tools |
|---|---|
| **Frontend** | React, Vite, React Router, plain CSS (dark minimal theme) |
| **Backend** | Node.js, Express 5, ES modules |
| **Database** | MongoDB Atlas with Mongoose |
| **Queue and cache** | Redis, BullMQ, ioredis |
| **Payments** | PayPal Invoicing API v2 and Webhooks (Sandbox) |
| **AI** | Google Gemini API (with a fallback model) for invoice and reminder drafting |
| **Auth and security** | JWT, bcrypt, Helmet, CORS allowlist, Zod validation, Redis-backed rate limiting |
| **Testing** | Vitest, Supertest, mongodb-memory-server |
| **Hosting** | Cloudflare (frontend), Render (API, workers, Key Value Redis), MongoDB Atlas |
| **Dev tooling** | Git and GitHub, Postman, ngrok (webhook testing), concurrently |

## Design decisions

- **Idempotency everywhere.** A unique request ID is sent with every PayPal create call, webhook events are deduplicated in Redis, and approving uses an atomic status check, so retries and double clicks never create duplicates.
- **Queue instead of inline calls.** PayPal calls run in workers with retries and exponential backoff, so a slow upstream never blocks a request.
- **AI output is untrusted input.** Drafts are forced into a schema and validated with Zod, and the user approves every money-affecting action.
- **Webhook signature verification.** Events are verified with PayPal before anything changes.
- **Ownership on every query.** Each query filters by the logged-in user, so users cannot read or approve each other's invoices.
- **Fail-fast configuration.** The app validates all environment variables at startup and refuses to boot if one is missing.
- **Graceful shutdown.** The API and workers finish in-flight work before exiting, so deploys do not drop jobs.

## Project structure

```text
Paidly/
├── Backend/
│   ├── config/          # database, redis, env validation
│   ├── middleware/      # auth, rate limiting
│   ├── models/          # User, Invoice, AgentAction
│   ├── routes/          # auth, invoices, agent, actions, stats, clients, webhook
│   ├── services/        # PayPal client + invoice calls, AI drafting
│   ├── queue/           # BullMQ queues
│   ├── workers/         # invoice worker, reminder worker
│   ├── tests/
│   ├── app.js           # Express app
│   └── server.js        # entry point
└── Frontend/
    └── src/
        ├── api/         # fetch wrapper
        ├── context/     # auth context
        ├── components/
        └── pages/       # Login, Register, Invoices, NewInvoice, Inbox, Clients
```

## API overview

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in, returns a JWT |
| GET | `/api/auth/me` | Current user |
| GET, POST | `/api/invoices` | List or create a draft |
| GET, DELETE | `/api/invoices/:id` | View, delete a draft, or cancel a sent invoice |
| POST | `/api/invoices/:id/approve` | Approve and queue for sending |
| POST | `/api/agent/draft-invoice` | AI draft from plain-text notes |
| GET | `/api/actions` | Pending AI reminders |
| POST | `/api/actions/:id/approve` or `/reject` | Act on a reminder |
| GET | `/api/stats` | Dashboard totals |
| GET | `/api/clients` | Per-client summary |
| POST | `/webhook/paypal` | PayPal webhook receiver (signature verified) |
| GET | `/health`, `/ready` | Liveness and readiness checks |

All `/api` routes except register and login require `Authorization: Bearer <token>`.

## Run it locally

**Prerequisites:** Node.js 22+, a MongoDB Atlas database, Redis (a free hosted instance works), a PayPal developer account, a Gemini API key, and ngrok for webhooks.

1. **Clone and install**

   ```bash
   git clone https://github.com/amar123s/Paidly.git
   cd Paidly/Backend && npm install
   cd ../Frontend && npm install
   ```

2. **Set up PayPal Sandbox**

   - In the PayPal Developer Dashboard, switch to **Sandbox**.
   - Create a **Merchant** app and copy its Client ID and Secret.
   - Enable Invoicing for the app and save.
   - Create a sandbox **Business** account and a **Personal** account (country: United States). Use the Personal account to pay test invoices.

3. **Configure environment variables.** Copy `Backend/.env.example` to `Backend/.env` and fill it in (see the table below). Create `Frontend/.env` with:

   ```text
   VITE_API_URL=http://localhost:5001
   ```

4. **Add the webhook.** Start ngrok (`ngrok http 5001`) and add a webhook to your PayPal app pointing to `https://<ngrok-url>/webhook/paypal`. Subscribe to the invoice paid, cancelled and refunded events, and copy the Webhook ID into `PAYPAL_WEBHOOK_ID`.

5. **Start everything**

   ```bash
   # Backend: API + invoice worker + reminder worker together
   cd Backend && npm run dev

   # Frontend (new terminal)
   cd Frontend && npm run dev
   ```

   Open `http://localhost:5173`.

## Environment variables

**Backend (`Backend/.env`)**

## Environment variables

**Backend (`Backend/.env`)**

| Variable | Description |
|---|---|
| `PORT` | API port (default: 5001, set automatically on Render) |
| `MONGO_URL` | MongoDB Atlas connection string |
| `PAYPAL_CLIENT_ID` / `PAYPAL_CLIENT_SECRET` | Sandbox app credentials |
| `PAYPAL_BASE_URL` | PayPal Sandbox API URL |
| `REDIS_URL` | Redis connection URL |
| `JWT_SECRET` | Random secret, 32 characters or more |
| `GEMINI_API_KEY` | Google Gemini API key |
| `AI_MODEL` | Primary AI model |
| `AI_FALLBACK_MODEL` | Fallback AI model |
| `PAYPAL_WEBHOOK_ID` | ID of the webhook you created |
| `CLIENT_URL` | Allowed frontend origin (e.g. `http://localhost:5173`) |

**Frontend**

| Variable | Description |
|---|---|
| `VITE_API_URL` | Public URL of the API (read at build time) |

Never commit `.env` files. Secrets belong in your host's environment settings.

## Testing

```bash
cd Backend && npm test
```

Tests cover authentication, per-user data isolation, input validation, and webhook duplicate handling. They use an in-memory MongoDB, and external services are mocked, so no real credentials are needed.

## Deployment

| Part | Host |
|---|---|
| Frontend | Cloudflare (static assets with SPA routing) |
| API and workers | Render Web Service (workers run in-process with `RUN_WORKERS=true`) |
| Redis | Render Key Value |
| Database | MongoDB Atlas |

After deploying, set the PayPal webhook URL to `https://<api-url>/webhook/paypal` and set `CLIENT_URL` on the API to the frontend's URL.

## Limitations

- Sandbox only: real payments are out of scope.
- On free hosting the API sleeps when idle, so the first request can be slow, and the free Redis instance does not persist data across restarts.
- The auth token is kept in `localStorage`, which is simple but exposed to XSS. An httpOnly cookie would be the next step.
- Password reset and multi-currency invoices are not implemented.

## License

MIT. See [LICENSE](LICENSE).
Roadmap
- Deploy the frontend and backend
- Harden PayPal webhook signature verification
