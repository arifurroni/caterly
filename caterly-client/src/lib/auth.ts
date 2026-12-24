import { betterAuth } from "better-auth";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";

// IMPORTANT: read the connection string from the environment (.env),
// never hardcode it. `process.env.DB_URI` only works in server code
// (this file is only ever imported by route handlers / server code).
const dbUri = process.env.DB_URI;
if (!dbUri) {
  // Fail loudly with an actionable message. Without this guard the
  // mongodb driver throws a cryptic "Cannot read properties of undefined
  // (reading 'startsWith')" that hides the real problem.
  throw new Error(
    "[Database] DB_URI is not set. Add it to this project's environment variables (Vercel > Settings > Environment Variables) and redeploy - BetterAuth cannot store users/sessions without it."
  );
}
const client = new MongoClient(dbUri);
// DB name: optional DB_NAME env (set it in production, e.g. "caterly").
// Falls back to "test" - the default MongoDB driver database - so
// existing local setups keep working unchanged.
const dbName = process.env.DB_NAME;
if (!dbName && process.env.NODE_ENV === "production") {
  // Same fallback as before, but never silently: if the backend pins a
  // different DB_NAME, users would land in "test" while the backend
  // reads another database and every API call would say "no account".
  console.warn(
    '[Database] DB_NAME is not set - BetterAuth is using the default "test" database. Set DB_NAME on the frontend project to match the backend.'
  );
}
const db = client.db(dbName || "test");

// Extra browser origins allowed to talk to BetterAuth (CSRF / origin
// checks). BETTER_AUTH_URL's own origin is always trusted by default;
// this list only adds MORE origins (e.g. a preview domain).
// Comma-separated in .env: BETTER_AUTH_TRUSTED_ORIGINS=https://a.com,https://b.com
const extraTrustedOrigins = (process.env.BETTER_AUTH_TRUSTED_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

export const auth = betterAuth({
  database: mongodbAdapter(db, {
    client,
  }),

  // --- Trusted origins (production CORS for auth endpoints) ---
  // In development also allow the local Next.js origin; in production
  // only BETTER_AUTH_URL's origin (trusted by default) + whatever is
  // listed in BETTER_AUTH_TRUSTED_ORIGINS.
  trustedOrigins:
    process.env.NODE_ENV !== "production"
      ? [...extraTrustedOrigins, "http://localhost:3000", "http://127.0.0.1:3000"]
      : extraTrustedOrigins,

  // --- Email & password registration / login ---
  emailAndPassword: {
    enabled: true,
  },

  // --- Google social login ---
  // Requires GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET in .env.
  // The provider is only registered when both values are present, so
  // the app keeps working (Google sign-in simply stays disabled) until
  // you add real credentials from
  // https://console.cloud.google.com/apis/credentials
  socialProviders: {
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          },
        }
      : {}),
  },

  // --- User model extra fields ---
  user: {
    additionalFields: {
      role: {
        type: "string",
        // Every new account starts as a customer
        defaultValue: "customer",
        // `input: false` means clients can NEVER send this field.
        // A sign-up body like { role: "admin" } is silently ignored,
        // so users cannot promote themselves (Admin / Manager are
        // assigned manually in the database only).
        input: false,
      },
      status: {
        type: "string",
        // Accounts start active; only an admin can deactivate one.
        // The backend re-reads this on EVERY authenticated request
        // (see requireAuth), so a deactivation takes effect at once.
        defaultValue: "active",
        input: false,
      },
    },
  },

  // --- JWT plugin ---
  // Issues signed JWTs (asymmetric Ed25519 keys stored in MongoDB,
  // public keys exposed at /api/auth/jwks) so the Express backend can
  // verify tokens without trusting anything the client sends.
  // Token payload = the session user (incl. role) + `sub` = user id.
  plugins: [jwt()],
});
