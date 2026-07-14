# InvoiceIQ

**AI-powered invoicing and collections for freelancers and small service businesses.**

InvoiceIQ helps independent professionals get paid without the awkwardness of chasing payment. Describe your work in plain language and the assistant drafts an itemized invoice. As due dates pass, it automatically drafts tone-appropriate follow-up messages — friendly, then firm, then a direct overdue notice — that you review and approve before anything is sent. The assistant drafts and tracks; you always decide what reaches your client.

This is a full-stack web application built as the second app for the AI Integration Capstone, and it is deliberately more advanced than the first: it has a real backend, a database, and a backend-mediated AI layer, where the first app was a client-side prototype.

---

## What it does

- **Generate invoices with AI** — describe the work, get a clean itemized invoice you can edit.
- **Track outstanding invoices** — a dashboard shows what is owed and how overdue each invoice is.
- **AI-drafted follow-ups** — the assistant drafts a reminder whose tone matches how overdue the invoice is.
- **Human-in-the-loop approval** — every drafted message waits in a Review Queue. Nothing is ever sent without your explicit approval. This is the core safety feature.
- **Client management** — keep a simple list of the clients you invoice.

---

## Architecture

InvoiceIQ is a full-stack application in two parts:

```
invoiceiq/
├── server/                 # Backend — Node.js + Express + SQLite
│   └── src/
│       ├── index.js        # Express entry point, serves API + built frontend
│       ├── routes/api.js   # All API endpoints (validation + error handling)
│       ├── db/
│       │   ├── database.js # SQLite setup + schema (clients, invoices, messages)
│       │   └── seed.js     # Demo data across all follow-up stages
│       ├── ai/assistant.js # The AI layer — mock by default, real-LLM ready
│       └── lib/schedule.js # Rules engine: which follow-up stage applies
│
└── client/                 # Frontend — React 18 + Vite
    └── src/
        ├── App.jsx         # Shell, tab navigation, shared data loading
        ├── components/     # Dashboard, CreateInvoice, ReviewQueue, Clients
        └── lib/            # api.js (fetch wrapper) + theme.js (design tokens)
```

**Frontend:** React 18 with Vite. Component-based UI, fast build.
**Backend:** Node.js + Express. Owns all business logic, model calls, and data access, so the browser never touches AI keys or client data.
**Database:** SQLite via Node's built-in `node:sqlite` — zero setup, the whole database is one local file. Every row carries an `account_id`, so the schema is ready for multi-tenant isolation. In production this would become PostgreSQL with identical models.
**AI layer:** A dedicated module that generates invoices and drafts follow-ups. It runs against a safe mock by default and calls a real LLM when a key is provided (see below).

---

## Getting started

### Prerequisites
- [Node.js](https://nodejs.org/) 22 or newer (uses the built-in SQLite module)
- npm

### Install and run (development)

Open two terminals.

**Terminal 1 — backend:**
```bash
cd server
npm install
npm run seed      # loads demo clients and invoices
npm run dev       # backend on http://localhost:4000
```

**Terminal 2 — frontend:**
```bash
cd client
npm install
npm run dev       # frontend on http://localhost:5173 (opens automatically)
```

The frontend proxies API calls to the backend automatically, so you just use the app at `http://localhost:5173`.

### Run as one production build

```bash
cd client && npm run build     # builds the frontend into client/dist
cd ../server && npm start      # backend serves the API AND the built frontend
```
Then open `http://localhost:4000`.

---

## The AI: mock by default, real-LLM ready

By default InvoiceIQ uses **mock AI** — the AI module returns realistic, well-structured output from local logic. This means the whole app works immediately with no API key, no cost, and nothing to break during a demo.

The **real LLM call is already written** in `server/src/ai/assistant.js`. To go live:

1. In the `server` folder, copy `.env.example` to `.env`.
2. Set `AI_MODE=live` and add `ANTHROPIC_API_KEY=your-key-here`.
3. Install the SDK: `npm install @anthropic-ai/sdk`.

Your key stays on your machine — `.env` is gitignored and never committed. Nothing else about the app changes; the same endpoints simply call a live model instead of the mock.

---

## Responsible AI

- **Human-in-the-loop by design.** The assistant drafts follow-up messages; it never sends them. Every message waits in the Review Queue for you to edit and approve.
- **No money movement.** InvoiceIQ tracks and drafts. It never processes payments or makes financial decisions.
- **Deterministic scheduling.** Timing of follow-ups is decided by a rules engine, not the model, so it is predictable.

---

## Deployment

The app is a standard containerizable full-stack service: build the frontend, and the backend serves both the API and the static build on a single port (it reads the `PORT` environment variable). This deploys to any modern container host. Note that AWS App Runner stopped accepting new customers as of April 30, 2026; the equivalent target today is Amazon ECS Express Mode or a similar host. For a SQLite prototype, deployment uses the local database file; a production deployment would point the same models at a managed PostgreSQL instance.

---

## License

Course project — Indiana Wesleyan University, AI Integration Capstone. Not licensed for production use.
