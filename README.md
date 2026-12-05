Paidly — AI-Powered Invoice Collections Agent
An AI-powered invoice automation platform that helps freelancers and small businesses get paid faster.

Describe an invoice in plain English. Paidly turns the request into a structured invoice draft, lets the user review and approve it, sends it through PayPal, and tracks payments and reminders automatically.

Project status: Working end-to-end with the PayPal Sandbox
Deployment: Runs locally; not yet deployed

Features
- AI invoice generation — Converts natural-language descriptions into structured invoice drafts using Google Gemini, with a configurable fallback model.
- Human-in-the-loop approval — Users review and approve invoice drafts before anything is sent.
- PayPal integration — Creates and sends invoices through the PayPal Invoicing API v2.
- Webhook-driven payment tracking — PayPal webhook events update invoice status automatically, without polling.
- Automated payment reminders — BullMQ workers schedule and process reminders asynchronously.
- Audit logging — Records agent operations in the AgentAction model.
- Authentication and ownership — JWT authentication, bcrypt password hashing, and per-user invoice access controls.
- Dashboard — React interface for authentication, invoice management, AI drafting, approvals, and statistics.

Key design decisions
- Asynchronous jobs: BullMQ workers handle background tasks so API requests do not need to wait for reminder processing.
- Webhooks instead of polling: PayPal events provide payment updates without repeatedly checking invoice status.
- OAuth token caching: The PayPal access token is cached until expiry instead of requesting a new token for every API call.
- Configurable AI models: Model names are read from environment variables, making it easier to switch the primary or fallback model.
- Human approval: AI-generated invoice details are reviewed before the application sends the invoice.
Tech Stack
Layer	Technology
Frontend	React (confirm whether you use Vite)
Backend	Node.js, Express
Database	MongoDB Atlas, Mongoose
Queue / Cache	Redis, BullMQ
Payments	PayPal Invoicing API v2, PayPal Webhooks (Sandbox)
AI	Google Gemini
Authentication	JWT, bcrypt
Development tools	nodemon, ngrok


Project Structure
Paidly/
├── Backend/
│   ├── config/           # Database and Redis configuration
│   ├── models/            # User, Invoice, AgentAction
│   ├── routes/            # Auth, invoice, agent, webhook routes
│   ├── services/
│   │   └── paypal/        # PayPal client and invoice service
│   ├── workers/           # BullMQ workers and background jobs
│   └── server.js
├── Frontend/
│   └── ...                # React application
└── README.md
Update this tree if your actual folders or filenames differ.

Getting Started
Prerequisites
- Node.js 18+
- MongoDB Atlas cluster or local MongoDB
- Redis instance (local or hosted)
- PayPal Developer Sandbox app with Invoicing enabled
- Google Gemini API key
- ngrok (for receiving PayPal webhooks during local development)
1. Clone the repository
git clone https://github.com/amar123s/Paidly.git
cd Paidly
2. Configure the backend
cd Backend
npm install
cp .env.example .env
Add your credentials to Backend/.env:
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
Never commit your real .env file or API credentials.
3. Start the backend API
npm run dev
4. Start the background worker
In a separate terminal, from the Backend directory:
npm run worker
5. Expose the webhook endpoint locally
In another terminal:
ngrok http 5001
Register the generated ngrok URL for your PayPal Sandbox app, pointing to the webhook endpoint:
https://YOUR-NGROK-DOMAIN/api/webhooks/paypal
Make sure this path matches the route configured in your application and subscribe to the PayPal events your webhook handler supports.
6. Start the frontend
In a separate terminal:
cd Frontend
npm install
npm run dev
Health check
GET /health
API Overview
Method	Endpoint	Description
POST	/api/auth/register	Create an account
POST	/api/auth/login	Log in and receive a JWT
POST	/api/agent/draft-invoice	Generate an invoice draft using AI
POST	/api/invoices	Create or approve and send an invoice
GET	/api/invoices	List the authenticated user's invoices
POST	/api/webhooks/paypal	Receive PayPal webhook events


Confirm these paths and behaviors against your actual route handlers before publishing.

Roadmap
- Add invoice cancellation and deletion
- Implement forgot-password flow
- Deploy the frontend and backend
- Harden PayPal webhook signature verification
- Add webhook idempotency tests
- Add automated tests for invoice and reminder workflows
