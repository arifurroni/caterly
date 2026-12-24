/**
 * Express application configuration.
 *
 * app.js only builds the app (middleware + routes) and exports it.
 * It does NOT start listening - that is server.js's job.
 * Keeping them separate makes the app testable later (e.g. with supertest).
 *
 * Middleware order matters:
 *   1. CORS           → allow the Next.js frontend to call us
 *   2. ensureDatabase → connect to MongoDB before any /api handler runs
 *   3. body parsing   → read JSON / form bodies
 *   4. routes         → /api/*
 *   5. notFound       → anything unmatched = 404
 *   6. errorHandler   → always last, catches everything above
 */
import express from "express";
import cors from "cors";
import connectDB from "./database/connection.js";
import routes from "./routes/index.js";
import notFound from "./middleware/not-found.middleware.js";
import errorHandler from "./middleware/error.middleware.js";
import { ApiError } from "./utils/api-error.js";
import { redactDbSecrets } from "./utils/redact.js";
import { stripeWebhook } from "./controllers/payment.controller.js";

const app = express();

// --- CORS: only the frontend origin(s) are allowed (from .env) ---
// CLIENT_URL may list several origins, comma-separated, e.g.
//   CLIENT_URL=https://caterly.vercel.app,https://caterly-abc123.vercel.app
// A single value (the old format) keeps working unchanged.
// Trailing slashes are stripped: CORS compares origins exactly, so
// "https://x.vercel.app/" would never match the browser's Origin header.
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

if (
  (process.env.VERCEL || process.env.NODE_ENV === "production") &&
  !process.env.CLIENT_URL
) {
  // Log-only: the API still works (curl, server-to-server), but browsers
  // on the frontend origin would be blocked by CORS - fail loudly in the
  // Vercel logs so this misconfiguration is found immediately.
  console.error(
    "[API] CLIENT_URL is not set - CORS will reject the production frontend. Add it to the Vercel backend project (Settings > Environment Variables) and redeploy."
  );
}

const corsOptions = {
  origin: allowedOrigins,
  credentials: true, // cookies / auth headers can be sent cross-origin
};
app.use(cors(corsOptions));

// --- Database: guarantee a connection before any API handler runs ---
// Why this exists: Vercel detects Express via the entry file (see
// vercel.com/docs/frameworks/backend/express). This project has BOTH
// src/app.js and src/server.js, and src/app.js - which exports the app
// and imports express directly - can be chosen as the entry. In that
// case src/server.js (and its connectDB() startup call) never runs, so
// without this middleware every query would buffer and time out in
// production while local development (npm run dev) works fine.
//
// Behavior:
//   - only /api requests wait for the connection;
//   - connectDB() caches its promise on globalThis, so warm serverless
//     invocations skip the wait entirely;
//   - a failed connection clears the cache -> the NEXT request retries;
//   - /api/health never blocks: it must answer with the real status even
//     when the DB is down (it still kicks off a reconnect attempt);
//   - failures become a clean 503 (no credentials, no stack traces).
const ensureDatabase = async (req, res, next) => {
  if (!req.path.startsWith("/api")) {
    return next();
  }

  const isHealthCheck = req.path.replace(/\/+$/, "") === "/api/health";
  if (isHealthCheck) {
    // Report-only: connectDB() logs success/failure itself.
    connectDB().catch(() => {});
    return next();
  }

  try {
    await connectDB();
    return next();
  } catch (error) {
    console.error(
      `[API] Database unavailable, request rejected: ${redactDbSecrets(error.message)}`
    );
    return next(
      ApiError.serviceUnavailable("Database unavailable. Please try again shortly.")
    );
  }
};
app.use(ensureDatabase);

// --- Stripe webhook: MUST be registered before express.json() ---
// stripe.webhooks.constructEvent verifies the Stripe-Signature header
// against the RAW request body; JSON parsing would corrupt it and make
// every signature check fail. This is the only route that needs it.
app.post(
  "/api/payments/webhook",
  express.raw({ type: "application/json" }),
  stripeWebhook
);

// --- Body parsing ---
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// --- Routes ---
app.use("/api", routes);

// --- 404 + centralized error handling (must stay last) ---
app.use(notFound);
app.use(errorHandler);

export default app;