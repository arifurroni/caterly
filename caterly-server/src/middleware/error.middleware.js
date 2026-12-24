/**
 * Centralized error handler.
 *
 * Express recognizes this middleware by its 4 parameters (err, req, res, next).
 * Every error in the app ends up here - controllers just `throw` or call
 * next(err), and this one place decides what the client sees.
 *
 * It also translates common MongoDB / Mongoose / body-parser errors into
 * friendly messages, and hides stack traces in production.
 */
import { sendError } from "../utils/api-response.js";
import { redactDbSecrets } from "../utils/redact.js";

/**
 * MongoDB / Mongoose failures that mean "the database is unavailable"
 * rather than "the request is wrong". They become a clean 503 so the
 * client can retry, instead of a misleading 500 with a driver message.
 */
const isDbUnavailableError = (err) => {
  if (!err) return false;
  return (
    err.name === "MongooseServerSelectionError" ||
    // MongoNetworkError, MongoServerSelectionError, MongoNotConnectedError...
    (typeof err.name === "string" && err.name.startsWith("Mongo")) ||
    (err.name === "MongooseError" && /buffering timed out/i.test(err.message)) ||
    /server selection/i.test(err.message || "")
  );
};

const errorHandler = (err, req, res, next) => {
  // If headers were already sent, delegate to Express's default handler
  if (res.headersSent) {
    return next(err);
  }

  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || "Internal server error";
  let errors = Array.isArray(err.errors) ? err.errors : [];

  // --- MongoDB: connection / server selection failure ---
  if (isDbUnavailableError(err)) {
    statusCode = 503;
    message = "Database unavailable. Please try again shortly.";
    errors = [];
  }

  // --- Mongoose: invalid ObjectId (e.g. /api/services/abc) ---
  if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid value for "${err.path}"`;
    errors = [];
  }

  // --- Mongoose: document validation failed ---
  if (err.name === "ValidationError") {
    statusCode = 400;
    message = "Validation failed";
    errors = Object.values(err.errors || {}).map((e) => e.message);
  }

  // --- MongoDB: duplicate key (unique index, e.g. same email twice) ---
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || "field";
    message = `A record with this ${field} already exists`;
    errors = [];
  }

  // --- body-parser: malformed JSON in the request body ---
  if (err.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Invalid JSON in request body";
    errors = [];
  }

  // --- body-parser: payload too large ---
  if (err.type === "entity.too.large") {
    statusCode = 413;
    message = "Request body is too large";
    errors = [];
  }

  // Unexpected server errors (500) get logged for debugging
  if (statusCode >= 500) {
    // Redacted: never let a connection string / credentials reach the logs.
    console.error(
      "[API] Unhandled error:",
      redactDbSecrets(err?.stack || err?.message || String(err))
    );
  }

  // Stack traces are never sent to the client (they are logged above instead)
  return sendError(res, message, statusCode, errors);
};

export default errorHandler;
