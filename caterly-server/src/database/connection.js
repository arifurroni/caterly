/**
 * MongoDB connection using Mongoose.
 *
 * connectDB() is called from two places:
 *   - src/server.js on local startup (npm run dev / npm start)
 *   - the ensureDatabase middleware in src/app.js before every /api
 *     request - this also covers Vercel, where the serverless entry may
 *     be src/app.js itself, in which case src/server.js never runs.
 *
 * It reads the connection string from the environment (.env locally,
 * Vercel project settings in production) - the credential is never
 * hardcoded in the code.
 *
 * Serverless notes (Vercel):
 *   - process.exit() is NEVER called here. On Vercel the function
 *     process must keep running so requests can still be served (and
 *     report a proper error) even if the DB is down.
 *   - the connect promise is cached on globalThis so warm invocations
 *     reuse one connection instead of opening a new one per request.
 *     A failed attempt clears the cache so the next request retries.
 *   - serverSelectionTimeoutMS bounds how long a request can hang while
 *     Atlas is unreachable (default is 30s, which is too slow for a
 *     serverless request; 10s fails fast and the next request retries).
 */
import mongoose from "mongoose";
import { redactDbSecrets } from "../utils/redact.js";

// Reuse the connection across hot reloads / serverless invocations.
const globalWithMongoose = global;

// Fail fast instead of the MongoDB driver's 30s default server-selection
// timeout - a serverless request should return a clean 503 quickly and
// let the NEXT request retry (the failed promise is cleared below).
const SERVER_SELECTION_TIMEOUT_MS = 10_000;

const connectDB = async () => {
  if (!globalWithMongoose._mongooseConnectPromise) {
    const dbUri = process.env.DB_URI;

    if (!dbUri) {
      // Throw instead of exiting: the caller decides what to do
      // (server.js exits locally, the request middleware answers 503).
      throw new Error(
        process.env.VERCEL || process.env.NODE_ENV === "production"
          ? "DB_URI is missing. Add it to this project's environment variables (Vercel > Settings > Environment Variables) and redeploy."
          : "DB_URI is missing. Add it to your .env file (see .env.example)."
      );
    }

    console.log("[Database] Connecting to MongoDB...");

    // Optional DB_NAME: if the URI has no database in its path,
    // MongoDB defaults to "test" - DB_NAME lets production pin a
    // real database name without changing the URI. Both apps must
    // use the SAME DB_NAME (see DEPLOYMENT.md section 3).
    const options = {
      serverSelectionTimeoutMS: SERVER_SELECTION_TIMEOUT_MS,
      ...(process.env.DB_NAME ? { dbName: process.env.DB_NAME } : {}),
    };

    globalWithMongoose._mongooseConnectPromise = mongoose
      .connect(dbUri, options)
      .then((conn) => {
        console.log(
          `[Database] MongoDB connection established: ${conn.connection.host}/${conn.connection.name}`
        );
        return conn.connection;
      })
      .catch((error) => {
        // Never let credentials reach the logs (redact just in case).
        console.error(
          `[Database] MongoDB connection failed: ${redactDbSecrets(error.message)}`
        );
        delete globalWithMongoose._mongooseConnectPromise; // allow retry
        throw error;
      });
  }

  return globalWithMongoose._mongooseConnectPromise;
};

export default connectDB;
