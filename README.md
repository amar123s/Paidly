Paidly: AI-Powered Invoice Collections Agent

Paidly helps freelancers and small businesses get paid faster. Describe an invoice in plain language, and Paidly's AI drafts it, the user approves it, and PayPal's Invoicing API sends it. Payment webhooks update invoice status in real time, and background workers handle automated payment reminders.

Status: Working end to end in the PayPal sandbox. Not yet deployed; runs locally.
Demo: [ADD GIF or screenshot here]

Features
AI draft invoices: natural-language input is turned into a structured invoice draft using Google Gemini, with a configurable fallback model.
Human-in-the-loop approval: nothing is sent until the user reviews and approves the draft.
PayPal Invoicing integration: invoices are created and sent through the PayPal Invoicing API (v2).
Webhook-driven status: PayPal webhooks mark invoices as PAID automatically, so there is no polling.
Automated reminders: a BullMQ worker schedules and runs payment reminders, and every agent action is logged (AgentAction) for auditability.
Authentication: JWT auth with bcrypt-hashed passwords; invoices are scoped per user, so ownership is enforced on every route.
Dashboard: React frontend with login, invoice list, AI drafting, approval flow, and stats.
Architecture
Client (React)
   |  REST + JWT
   v
Express API ──> MongoDB Atlas (users, invoices, agent actions)
   |   |
   |   └──> Gemini API (draft generation)
   |
   ├──> PayPal Invoicing API (create / send)
   |
   └──> Redis / BullMQ queue ──> Worker (reminders, async jobs)

PayPal ──webhook──> /api/webhooks ──> invoice status update

Key design decisions

Queue for async work: sending invoices and reminders run in BullMQ workers so API responses stay fast and failed jobs can be retried.
Webhooks over polling: payment state comes from PayPal events, so status stays accurate and API usage stays low.
OAuth token caching: the PayPal access token is cached until expiry instead of being requested on every call.
Model config in .env: AI model names are configurable, so the provider can be swapped without code changes.
Tech Stack
Layer	Technology
Backend	Node.js, Express
Database	MongoDB Atlas, Mongoose
Queue / Cache	Redis, BullMQ
Payments	PayPal Invoicing API (Sandbox), Webhooks
AI	Google Gemini
Auth	JWT, bcrypt
Frontend	[FILL IN: e.g. React, Vite]
Dev tooling	nodemon, ngrok (webhook testing)
Project Structure
PAYPAL/
├── Backend/
│   ├── config/          # Database and Redis config
│   ├── models/          # User, Invoice, AgentAction
│   ├── routes/          # auth, invoice, agent, webhook routes
│   ├── services/paypal/ # PayPal client (token cache), invoice service
│   ├── workers/         # BullMQ workers (invoice, reminders)
│   └── server.js
└── Frontend/
Getting Started
Prerequisites
Node.js 18+
MongoDB Atlas cluster (or local MongoDB)
Redis (local or hosted)
PayPal Developer sandbox app (Invoicing enabled)
Gemini API key
ngrok (to receive webhooks locally)
Setup
bash
git clone https://github.com/amar123s/Paidly.git
cd PAYPAL/Backend
npm install
cp .env.example .env   # then fill in the values below
Environment variables
PORT=5001
MONGO_URI=
JWT_SECRET=
REDIS_URL=
PAYPAL_CLIENT_ID=
PAYPAL_CLIENT_SECRET=
PAYPAL_WEBHOOK_ID=
GEMINI_API_KEY=
AI_MODEL=
AI_FALLBACK_MODEL=
Run
bash
# terminal 1: API
npm run dev

# terminal 2: background worker
npm run worker

# terminal 3: expose webhooks to PayPal
ngrok http 5001

Register the ngrok URL (/api/webhooks/...) as a webhook in your PayPal sandbox app, then start the frontend:

bash
cd ../Frontend
npm install
npm run dev

Health check: GET /health

API Overview
Method	Endpoint	Description
POST	/api/auth/register	Create account
POST	/api/auth/login	Log in, receive JWT
POST	/api/agent/draft-invoice	AI drafts an invoice from text
POST	/api/invoices	Create / approve and send an invoice
GET	/api/invoices	List the user's invoices
POST	/api/webhooks/paypal	PayPal event receiver

(Adjust paths to match your routes.)

Roadmap
Cancel/delete invoices
Forgot-password flow
Deployment (backend + frontend)
Webhook signature verification hardening and idempotency tests

Author
Amar Bholwankar