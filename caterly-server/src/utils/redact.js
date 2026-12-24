/**
 * Redaction helper for log messages.
 *
 * MongoDB / Mongoose error messages normally contain only hostnames,
 * but this makes absolutely sure that neither the connection string nor
 * its credentials can ever end up in logs or API responses, even if a
 * driver error message embeds part of the URI.
 */

/**
 * Removes secrets from a string:
 *   - the configured DB_URI value (exact match, if present)
 *   - any `mongodb://user:password@` style credentials
 *
 * Returns the input unchanged when it is not a string (so it can be
 * composed with `error.stack` etc. without type checks at call sites).
 */
const redactDbSecrets = (text) => {
  if (typeof text !== "string") return text;

  let out = text;

  const dbUri = process.env.DB_URI;
  if (dbUri) {
    out = out.split(dbUri).join("[redacted DB_URI]");
  }

  // Credentials between the scheme and the host: mongodb(+srv)://user:pass@
  out = out.replace(/(mongodb(?:\+srv)?:\/\/)([^@\s/]+)@/gi, "$1[redacted]@");

  return out;
};

export { redactDbSecrets };
