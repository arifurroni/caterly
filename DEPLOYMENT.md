# Caterly — Deployment Guide (Vercel + MongoDB Atlas)

This guide deploys **two Vercel projects from one repository**:

| Project | Root Directory | Stack |
|---|---|---|
| Frontend | `caterly-client` | Next.js 16 (App Router) |
| Backend | `caterly-server` | Express 5 (native ES Modules) |

Both apps share one **MongoDB Atlas** database. No secret values live in this
repository — all secrets are entered in the Vercel dashboard (or a local
`.env`, which is git-ignored). See [`README.md`](./README.md) for the project
overview.

> **Placeholders:** `<your-frontend>` = frontend deployment host,
> `<your-backend>` = backend deployment host, e.g. `caterly-abc123.vercel.app`.
> Prefer a custom domain for the frontend — BetterAuth cookies are
> `__Secure-`/`SameSite=Lax`, so the frontend must be served over **HTTPS**
> (automatic on `*.vercel.app`).

---

## 1. Frontend Vercel deployment steps

1. Push the repository to GitHub (the current folder is not yet a git repo:
   `git init`, add a remote, push).
2. In Vercel: **Add New → Project → Import** the repository.
3. Set **Root Directory** to `caterly-client`. Framework preset auto-detects
   **Next.js** — no build command or output directory overrides are needed.
4. **Before the first deploy**, add every frontend environment variable from
   section 3 (in particular `NEXT_PUBLIC_API_URL` — it is inlined **at build
   time**; a production build without it fails fast by design).
5. Click **Deploy**.

Notes:

- No `vercel.json` is required for the frontend.
- ⚠️ The **first deployment of a new Vercel project goes to production**
  (even without `--prod`) — set the environment variables first.
- Subsequent updates: push to the production branch, or use preview
  deployments for testing.
- The frontend contains **no backend secrets**: only `NEXT_PUBLIC_*`
  (public) values and BetterAuth/DB variables that belong to the Next.js
  app itself (see section 3).

## 2. Backend Vercel deployment steps

1. **Add New → Project → Import the same repository** a second time.
2. Set **Root Directory** to `caterly-server`.
3. Add every backend environment variable from section 3.
4. Click **Deploy**. Vercel detects Express automatically — no build
   command, no output directory, **no `vercel.json`**.
5. Verify: `GET https://<your-backend>.vercel.app/api/health` must return
   `"status": "ok"` with `"database": "connected"`.

Why no `vercel.json` (verified against the official Vercel Express guide,
`vercel.com/docs/frameworks/backend/express`, updated 2026-12-16):

- Vercel detects Express when the entry file imports `express` at
  `src/server.{js,mjs,cjs,ts,cts,mts}` — our `src/server.js` matches, and the
  whole app runs as **one Vercel Function** (Fluid compute handles
  concurrency).
- Both entry styles are officially supported: `export default app` **or**
  keeping `app.listen()`. Caterly uses **both, split cleanly**:
  - `src/app.js` — the Express app only (middleware + routes,
    `export default app`), importable by Vercel or tests;
  - `src/server.js` — local development startup (`.env` → DB connect →
    `app.listen(PORT)`), unchanged for `npm run dev` / `npm start`.
- **DB connection is entry-independent**: Vercel may pick either file as
  the entry (`src/app.js` matches the Express detection paths too). An
  `ensureDatabase` middleware in `src/app.js` therefore connects to
  MongoDB **before any `/api` handler runs**, so the app works no matter
  which entry Vercel chooses — previously only `src/server.js` called
  `connectDB()`, and an `src/app.js` entry meant every query buffered
  until it timed out in production while local dev worked fine.
- `package.json` has `"type": "module"` (required for the ESM backend).
- On Vercel (`process.env.VERCEL` set), a failed DB connect logs a warning
  and keeps serving — the cached connection retries on the next request
  instead of crashing the instance (see section 5).
- If you ever serve static files from Express, put them in `public/`
  (Vercel ignores `express.static()`); the API currently serves JSON only.

## 3. Required environment variables for each project

Set these in **Vercel → Project → Settings → Environment Variables**
(Production, and Preview if you use previews). Names are exactly as read by
the code — do not rename them.

### Frontend project (`caterly-client`)

| Variable | Required | Value / notes |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | ✅ | Backend origin, no trailing slash: `https://<your-backend>.vercel.app`. **Inlined at build time — set it before the first build.** A production build without it fails fast. |
| `BETTER_AUTH_URL` | ✅ | Frontend origin, no trailing slash: `https://<your-frontend>.vercel.app`. Becomes the JWT `iss`/`aud`. |
| `BETTER_AUTH_SECRET` | ✅ | BetterAuth signing secret — generate with `npx @better-auth/cli secret`. Never commit it. |
| `DB_URI` | ✅ | MongoDB Atlas connection string (BetterAuth stores users/sessions here). |
| `DB_NAME` | ✅ | Pinned database name (e.g. `caterly`) — avoids the `test` default. |
| `GOOGLE_CLIENT_ID` | for Google login | From Google Cloud Console (see section 6). |
| `GOOGLE_CLIENT_SECRET` | for Google login | From Google Cloud Console. |
| `BETTER_AUTH_TRUSTED_ORIGINS` | optional | Extra origins allowed to call auth endpoints, comma-separated (e.g. preview deployment URLs). The `BETTER_AUTH_URL` origin is always trusted. |

> BetterAuth runs **inside the Next.js app**, which is why its variables
> belong to the frontend project. The backend never needs
> `BETTER_AUTH_SECRET` — it verifies tokens via BetterAuth's public JWKS.

### Backend project (`caterly-server`)

| Variable | Required | Value / notes |
|---|---|---|
| `CLIENT_URL` | ✅ | Frontend origin(s) for **CORS and Stripe redirects**, comma-separated if several. **First entry = Stripe return URL**, so put the production frontend first: `https://<your-frontend>.vercel.app` |
| `AUTH_BASE_URL` | ✅ | Frontend origin used to fetch JWKS and verify JWT `iss`/`aud` — must **equal the origin of `BETTER_AUTH_URL` exactly** (no trailing slash): `https://<your-frontend>.vercel.app` |
| `DB_URI` | ✅ | Same Atlas connection string as the frontend (shared database). |
| `DB_NAME` | ✅ | Same pinned database name as the frontend. |
| `STRIPE_SECRET_KEY` | for payments | **Test key** (`sk_test_…`) until you explicitly go live (section 8). Server-side only. |
| `STRIPE_WEBHOOK_SECRET` | for payments | `whsec_…` signing secret of the production webhook endpoint (section 8). |
| `STRIPE_CURRENCY` | optional | Defaults to `usd`. |
| `GEMINI_API_KEY` | for AI chat | Server-side only (section 9). |
| `GEMINI_MODEL` | optional | Model override (defaults to `gemini-3.5-flash-lite`). |
| `PORT` | ❌ | Local dev only — Vercel provides its own port. |
| `NODE_ENV` | ❌ | Set automatically to `production` by Vercel. |

**Security rules**

- Never prefix a secret with `NEXT_PUBLIC_` — everything `NEXT_PUBLIC_*` is
  embedded in the browser bundle.
- Never hardcode credentials or production URLs in source; everything above
  comes from the environment.
- Local `.env` files are git-ignored on both projects
  (`.env.example` files contain placeholders only and are the only env files
  committed).

## 4. How to configure frontend and backend production URLs

After both deployments exist, collect the two origins:

```
FRONTEND = https://<your-frontend>.vercel.app     (no trailing slash)
BACKEND  = https://<your-backend>.vercel.app      (no trailing slash)
```

Then set **all four** values — they must stay in sync:

| Where | Variable | Value |
|---|---|---|
| Frontend env | `NEXT_PUBLIC_API_URL` | `BACKEND` |
| Frontend env | `BETTER_AUTH_URL` | `FRONTEND` |
| Backend env | `AUTH_BASE_URL` | `FRONTEND` (same origin as `BETTER_AUTH_URL`) |
| Backend env | `CLIENT_URL` | `FRONTEND` (first entry) |

What breaks if they don't match:

- `AUTH_BASE_URL` ≠ `BETTER_AUTH_URL` origin → JWT issuer/audience mismatch →
  every authenticated API call returns **401**.
- `CLIENT_URL` wrong → browser requests blocked by **CORS**; Stripe
  success/cancel redirects point to the wrong site.
- `NEXT_PUBLIC_API_URL` missing/old → frontend calls the wrong backend
  (build fails fast if missing entirely).

Changing any of these requires a **rebuild** of the frontend
(`NEXT_PUBLIC_*` and BetterAuth config are baked in at build time).

## 5. MongoDB Atlas configuration

1. Create a cluster (M0 free tier is fine to start) in the Atlas dashboard.
2. **Database Access:** create a DB user with read/write on the target
   database; copy its connection string (never commit it).
3. **Network Access:** add an IP allowlist entry. For Vercel, `0.0.0.0/0`
   (all IPs) is the simple option on the free tier, or use Vercel's static
   egress IPs if you prefer locking it down.
4. Build the connection string:
   `mongodb+srv://<user>:<password>@<cluster>/<db>?retryWrites=true&w=majority`
   — set the database name in the path (or rely on `DB_NAME`).
5. Set **the same `DB_URI` + `DB_NAME`** in *both* Vercel projects (the
   frontend uses it for BetterAuth; the backend for all business data).
6. Run the seed script once (locally) if you want the demo packages:
   `npm run seed` in `caterly-server`.

Serverless behavior (already implemented — no action needed):

- `ensureDatabase` (in `src/app.js`) awaits the connection before any
  `/api` request is handled, so the app works whichever file Vercel uses
  as the entry point. `/api/health` is exempt (it must answer even when
  the DB is down) but still triggers a reconnect attempt.
- The connection promise is cached on `globalThis`, so warm function
  invocations **reuse** the connection instead of opening a new one per
  request. Connection attempts fail fast (`serverSelectionTimeoutMS` 10s).
- A failed connect **throws** (it never calls `process.exit`); the request
  completes with a clean `503 {"message":"Database unavailable…"}` and the
  next request retries the connection.
- No credentials appear in logs or API responses — health checks report
  only `connected`/`disconnected` plus the `databaseName` in use (use it
  to confirm frontend and backend point at the same database), and log
  lines are passed through `src/utils/redact.js`.

## 6. BetterAuth production configuration

1. **`BETTER_AUTH_URL` (frontend)** = the exact deployed origin, no trailing
   slash. BetterAuth signs JWTs with `iss`/`aud` = this origin, and the
   backend checks the same value via `AUTH_BASE_URL`.
2. **`BETTER_AUTH_SECRET` (frontend)** — generate per environment:
   `npx @better-auth/cli secret`. Rotating it invalidates existing sessions.
3. **Trusted origins** — the `BETTER_AUTH_URL` origin is always trusted. Add
   any extra browser origins (e.g. `https://<preview>.vercel.app`) to
   `BETTER_AUTH_TRUSTED_ORIGINS`, comma-separated. `http://localhost:3000` is
   only added automatically when `NODE_ENV !== "production"` — production
   never trusts localhost.
4. **Cookies (HTTPS)** — over HTTPS, BetterAuth automatically prefixes
   cookies with `__Secure-` and sets `Secure; HttpOnly; SameSite=Lax`
   (7-day session). The app's route guard (`src/proxy.ts`) checks both the
   prefixed and unprefixed cookie names, so it works in dev (HTTP) and
   production (HTTPS) alike. Session data persists in MongoDB, so logins
   survive serverless cold starts.
5. **Google login** — in Google Cloud Console → Credentials → your OAuth
   client, add the authorized redirect URI:
   `https://<your-frontend>.vercel.app/api/auth/callback/google`
   then set `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` on the frontend
   project. (Test users must be added to the OAuth consent screen while in
   testing mode.)
6. **JWT flow (frontend ↔ backend):** the browser asks BetterAuth for a
   token (`/api/auth/token`, cookie-based, same origin), sends it as
   `Authorization: Bearer <jwt>` to the Express API; Express verifies the
   signature against `AUTH_BASE_URL/api/auth/jwks` plus issuer/audience — no
   shared secret between the apps.
7. **Logout** clears the session cookie/session record via BetterAuth; the
   backend stateless JWT then simply fails verification on the next request
   (or is rejected on role/status checks).

Authentication and authorization are **not** weakened anywhere for
deployment: role checks (`requireRole`), account-status checks and the
optimistic `proxy.ts` redirect all remain in place.

## 7. CORS configuration

- The backend allows **only** origins listed in `CLIENT_URL`
  (comma-separated). There is **no wildcard origin with credentials**.
- Production value: `CLIENT_URL=https://<your-frontend>.vercel.app`
  (add the local origin only in local dev, e.g.
  `CLIENT_URL=http://localhost:3000,https://<your-frontend>.vercel.app`).
- Preflight `OPTIONS` is answered with the allowed methods
  (`GET,HEAD,PUT,PATCH,POST,DELETE`) and headers
  (`content-type,authorization`), and `Access-Control-Allow-Credentials: true`
  is echoed **only** for allowed origins — blocked origins receive no
  `Access-Control-Allow-Origin` header (verified for simple and preflight
  requests).
- Requests authenticate via the `Authorization` header (Bearer JWT), so no
  cross-origin cookies are required for API calls; `credentials: include` is
  still sent for same-origin BetterAuth calls.
- After deploy, confirm in the browser devtools Network tab that API calls
  to the backend show no CORS errors.

## 8. Stripe sandbox configuration

**Keep sandbox (test) mode until you explicitly configure production
credentials — do not switch to live mode automatically.**

Local development:

- Test keys: Stripe Dashboard → Developers → API keys (Test mode) →
  `STRIPE_SECRET_KEY=sk_test_…`.
- Webhook secret: run
  `stripe listen --forward-to localhost:5000/api/payments/webhook` and use
  the printed `whsec_…` as `STRIPE_WEBHOOK_SECRET` (or a Dashboard webhook's
  signing secret).

Production (still test mode):

1. Stripe Dashboard → Developers → **Webhooks → Add endpoint**:
   `https://<your-backend>.vercel.app/api/payments/webhook`
2. Copy **that endpoint's** signing secret into the backend
   `STRIPE_WEBHOOK_SECRET` (secrets are per-endpoint).
3. Keep `STRIPE_SECRET_KEY` as the **test** key while validating the flow.

How payments work (unchanged): the backend creates a Stripe-hosted Checkout
session and returns its URL (no publishable key / Stripe.js needed); success
and cancel return URLs are derived from the **first** `CLIENT_URL` origin;
the webhook verifies the signature against the **raw** request body; the
backend then verifies the session server-side and updates the booking/payment
records exactly once (duplicate deliveries are idempotent).

Going live later (your decision, manual): switch the Dashboard to Live mode,
replace `STRIPE_SECRET_KEY` with `sk_live_…`, create a **new** webhook
endpoint for production and replace `STRIPE_WEBHOOK_SECRET`, then redeploy
the backend.

## 9. Gemini API configuration

1. Get a key at https://aistudio.google.com/apikey.
2. Set `GEMINI_API_KEY` **only on the backend project** — it is read by
   `src/services/ai.service.js` at request time and never sent to the
   browser or included in any response.
3. Optional: `GEMINI_MODEL` to override the default model.
4. Failure behavior (already implemented): missing key → `503` with a clear
   message; requests have a timeout (`AbortSignal.timeout`) and retry on
   `429`/`503`; error responses never contain the key or prompt contents.
5. The assistant answers from a live read of **published** packages only —
   verify after deploy that quotes/menus match the catalog.

Never expose Gemini credentials through `NEXT_PUBLIC_*` or client code.

## 10. Post-deployment testing checklist

Run this after both projects are live:

**Backend**

- [ ] `GET https://<your-backend>.vercel.app/api/health` →
      `{"data":{"status":"ok","database":"connected",...}}`
- [ ] `GET .../api/packages`, `.../api/categories` → 200 with data
- [ ] Wrong-origin request gets **no** `Access-Control-Allow-Origin` header
- [ ] Check Vercel → Logs for the backend function for cold-start/DB errors

**Frontend + auth**

- [ ] Home page and `/packages` render live package data
      (proves `NEXT_PUBLIC_API_URL`)
- [ ] Sign up / sign in with email+password on the production domain;
      session survives a page refresh
- [ ] Google login completes the full round trip (redirect URI configured)
- [ ] Logged out: visiting `/dashboard` redirects to `/login`
- [ ] Logged in: each role lands on its own dashboard; refreshing dynamic
      pages (`/packages/<slug>`, `/dashboard/customer/bookings/<id>`) does
      **not** 404
- [ ] Logout ends the session (subsequent API calls are rejected)

**API integration**

- [ ] Authenticated calls work from the deployed frontend:
      `/api/auth/me` and `/api/bookings` return 200 (JWT chain)
- [ ] Create a booking → appears in the customer dashboard
- [ ] Wrong-role access is still rejected (e.g. customer hitting an admin
      endpoint → 403)
- [ ] `POST /api/contact` and `POST /api/newsletter` → 201 from the UI

**Payments (test mode)**

- [ ] “Pay” opens Stripe Checkout hosted by Stripe; test card completes
- [ ] Success returns to the frontend and the booking shows Paid
- [ ] Webhook delivery shows **200** in Stripe → Developers → Webhooks
      (and events appear in the endpoint's log)

**AI**

- [ ] Assistant replies using current published package data
- [ ] Response contains no API key / system prompt leakage

**Housekeeping**

- [ ] Replace the placeholder Live URLs in `README.md`
- [ ] Confirm `.env` files are not in Git (`git status` shows only
      `.env.example`)
- [ ] Confirm no secrets appear in the repository or docs
