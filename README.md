# Caterly

**Caterly** is a full-stack Catering Service Management Platform: customers browse catering packages and book events online, managers run their packages/bookings/payments through a dashboard, admins oversee the whole platform, and an AI assistant answers catalog questions — all backed by a role-based API.

## Live URL

> **Deployment in progress** — update the two links below after the Vercel projects are live.

| App | URL |
|---|---|
| Frontend (Next.js) | `https://<your-frontend>.vercel.app` *(placeholder)* |
| Backend API (Express) | `https://<your-backend>.vercel.app` *(placeholder)* |

## Repository layout

```
caterly/
├── caterly-client/   # Next.js 16 frontend (App Router)
└── caterly-server/   # Express 5 backend + MongoDB
```

## Key features

**Public site**
- Catering package catalog with search, category filters, sorting and pagination
- Package detail pages (menus, highlights, pricing, guest ranges)
- Categories with package counts, about & contact pages, newsletter signup

**Authentication & authorization**
- Email/password sign-up & sign-in plus Google social login (BetterAuth)
- JWT-based API auth — the backend verifies tokens against BetterAuth's public JWKS (no shared secrets between apps)
- Three roles: `customer`, `manager`, `admin`, plus server-enforced account status (deactivated accounts are rejected on every request)

**Customer dashboard**
- Booking creation from any package (amount/status computed server-side — tamper-proof)
- Booking lifecycle tracking, cancel-own-pending, profile with business fields
- Pay with Stripe-hosted Checkout; payment attempts & receipts visible

**Manager dashboard**
- Overview with revenue/status analytics charts
- Package management: create, edit, publish/unpublish (drafts hidden from the public site)
- Booking request workflow: confirm / reject, event status flow (Preparation → In Progress → Completed)
- Payments: awaiting-payment queue + history (read-only)

**Admin dashboard**
- Platform overview, user management (change roles, activate/deactivate — never self)
- All packages, bookings and transactions with filters/search
- Category CRUD

**Payments (Stripe)**
- Stripe-hosted Checkout (no card data touches our servers), server-side session verification, webhook handling with signature verification on the raw body

**Caterly Assistant (AI)**
- Gemini-powered chatbot grounded in a live read of *published* packages — it cannot invent prices/menus and can never modify bookings or payments

**Ops**
- Health endpoint, central error handling, request validation, CORS locked to configured frontend origins

## Technologies used

| Layer | Stack |
|---|---|
| Frontend | Next.js 16 (App Router, Cache Components, Turbopack), React 19, TypeScript, Tailwind CSS 4, Framer Motion, Recharts |
| UI | shadcn-style components (Base UI / Radix), Lucide icons, embla carousel |
| Backend | Node.js, Express 5, MongoDB via Mongoose 9 |
| Auth | BetterAuth (MongoDB adapter + JWT plugin), `jose` for JWKS JWT verification |
| Payments | Stripe Checkout (server-side SDK) |
| AI | Google Gemini (server-side REST call) |
| Database | MongoDB Atlas |
| Hosting | Vercel (frontend + backend), MongoDB Atlas (database) |

## NPM packages used

**caterly-client (runtime)** — `next`, `react`, `react-dom`, `better-auth`, `@better-auth/mongo-adapter`, `mongodb`, `framer-motion`, `motion`, `lucide-react`, `recharts`, `embla-carousel-react`, `react-day-picker`, `date-fns`, `cmdk`, `class-variance-authority`, `cn`, `input-otp`, `react-resizable-panels`, `@base-ui/react`, `@shadcn/react`, `shadcn`, `shiki`, `tw-animate-css`

**caterly-client (dev)** — `typescript`, `tailwindcss`, `@tailwindcss/turbopack`, `eslint`, `eslint-config-next`, `babel-plugin-react-compiler`, `@types/node`, `@types/react`, `@types/react-dom`

**caterly-server** — `express`, `cors`, `mongoose`, `jose`, `stripe`, `dotenv`

## Environment variable setup

Copy each example file and fill in your own values. **Never commit real `.env` files** — both `.gitignore`s exclude them; only the secret-free `.env.example` files belong in Git.

### caterly-client → `.env` (from `.env.example`)

| Variable | Purpose | Example |
|---|---|---|
| `BETTER_AUTH_SECRET` | BetterAuth signing secret — `npx @better-auth/cli secret` | *(generate, keep secret)* |
| `BETTER_AUTH_URL` | This app's own origin. **In production it must equal the deployed origin exactly** (becomes JWT `iss`/`aud`) | `http://localhost:3000` → `https://<frontend>.vercel.app` |
| `BETTER_AUTH_TRUSTED_ORIGINS` | Extra origins allowed to call auth endpoints, comma-separated (optional) | *(empty)* |
| `DB_URI` | MongoDB connection string (Atlas in production) | `mongodb+srv://…` *(never commit)* |
| `DB_NAME` | Database name to pin (falls back to `test`) | `caterly` |
| `NEXT_PUBLIC_API_URL` | Backend base URL — **inlined at build time**, set it in Vercel *before* the first build | `http://localhost:5000` → `https://<backend>.vercel.app` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth app credentials | *(from Google Cloud console)* |

### caterly-server → `.env` (from `.env.example`)

| Variable | Purpose | Example |
|---|---|---|
| `PORT` | Local server port (Vercel supplies its own) | `5000` |
| `NODE_ENV` | `development` / `production` | `development` |
| `CLIENT_URL` | Frontend origin(s) for CORS **and** Stripe redirects — comma-separated allowed; **first entry** is used for Stripe return URLs | `http://localhost:3000` → `https://<frontend>.vercel.app` |
| `AUTH_BASE_URL` | Frontend origin used to fetch JWKS and verify JWT `iss`/`aud` — must equal the frontend's `BETTER_AUTH_URL` origin | `https://<frontend>.vercel.app` |
| `DB_URI` / `DB_NAME` | Same Atlas connection as the client (shared database) | *(never commit)* |
| `STRIPE_SECRET_KEY` | Stripe **secret** key — test keys locally, **live keys** in production | `sk_test_…` / `sk_live_…` *(never commit)* |
| `STRIPE_WEBHOOK_SECRET` | Signing secret for `POST /api/payments/webhook` (per-endpoint) | `whsec_…` *(never commit)* |
| `STRIPE_CURRENCY` | Checkout currency (optional, default `usd`) | `usd` |
| `GEMINI_API_KEY` | Google Gemini key — read server-side only, never sent to the browser | *(from aistudio.google.com)* |
| `GEMINI_MODEL` | Optional model override | `gemini-3.5-flash-lite` |

> No secret values are stored in this repository. All examples above are placeholders.

## Installation instructions

**Prerequisites:** Node.js 20+, npm, a MongoDB Atlas cluster (or local MongoDB).

```bash
# 1. clone the repository
git clone <repo-url>
cd caterly

# 2. backend
cd caterly-server
npm install
cp .env.example .env      # then fill in your values (DB_URI at minimum)
npm run seed              # optional: load demo packages
npm run dev               # API on http://localhost:5000

# 3. frontend (new terminal)
cd ../caterly-client
npm install
cp .env.example .env      # then fill in your values
npm run dev               # web on http://localhost:3000
```

Open `http://localhost:3000`. Verify the API at `http://localhost:5000/api/health`.

**Tests:** the API regression suites are PowerShell scripts (sign in, exercise every workflow, assert responses). Run them against the local stack:

```powershell
powershell -ExecutionPolicy Bypass -File <path-to-suite>.ps1
```

## Deploying to Vercel (frontend + backend) with MongoDB Atlas

> **Full step-by-step production guide:** see [`DEPLOYMENT.md`](./DEPLOYMENT.md)
> (frontend/backend Vercel steps, per-project env vars, URL wiring, Atlas,
> BetterAuth, CORS, Stripe sandbox, Gemini, post-deploy checklist).

1. **Database — MongoDB Atlas**
   - Create a cluster and a DB user; add `0.0.0.0/0` (or Vercel's IPs) to the Network Access allowlist.
   - Use one connection string for both apps (`DB_URI`), plus `DB_NAME=caterly`.
2. **Backend project** — import the repo, set **Root Directory** to `caterly-server` (no `vercel.json` needed; Vercel runs `src/server.js` as a single function), set the server env vars above with production values.
3. **Frontend project** — second Vercel project, **Root Directory** `caterly-client`, set `NEXT_PUBLIC_API_URL` to the backend URL **before the first build**, then `BETTER_AUTH_URL` to the frontend URL.
4. **Stripe** — Dashboard → Developers → Webhooks → add `https://<backend>.vercel.app/api/payments/webhook`, copy its signing secret into `STRIPE_WEBHOOK_SECRET`; switch keys to **live** for production.
5. **Google OAuth** — add `https://<frontend>.vercel.app/api/auth/callback/google` as an authorized redirect URI.
6. Keep `AUTH_BASE_URL` (server) = `BETTER_AUTH_URL` (client) = the frontend origin, and `CLIENT_URL` = the frontend origin — otherwise JWT verification or CORS will reject requests.

## License

UNLICENSED (course project).
