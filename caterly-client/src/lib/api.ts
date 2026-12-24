/**
 * Small helper for calling the Express backend (port 5000) with a
 * BetterAuth JWT attached.
 *
 * Flow:
 *   1. ask BetterAuth (same origin, cookie-based) for a JWT -> /api/auth/token
 *   2. send it as `Authorization: Bearer <token>` to the Express API
 *   3. Express verifies the signature against BetterAuth's public JWKS -
 *      the token is never trusted blindly.
 *
 * Usage:
 *   const res = await apiFetch("/auth/me");
 *   if (!res.success) console.log(res.message);
 */

/**
 * Backend origin. NEXT_PUBLIC_API_URL is inlined at BUILD time, so a
 * production build without it must fail loudly instead of silently
 * calling http://localhost:5000. The localhost value is dev-only.
 */
function resolveApiBase(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL;
  if (configured) return configured;
  if (process.env.NODE_ENV !== "production") return "http://localhost:5000";
  throw new Error(
    "NEXT_PUBLIC_API_URL is not set. Configure it in the Vercel frontend project (Settings > Environment Variables) and rebuild."
  );
}

const API_BASE = resolveApiBase();

/** Returns a JWT for the current session, or null if not logged in. */
export async function getAuthToken(): Promise<string | null> {
  try {
    const res = await fetch("/api/auth/token", { credentials: "include" });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.token ?? null;
  } catch {
    return null;
  }
}

/** Calls the Express API. Attaches the JWT automatically when logged in. */
export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getAuthToken();

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const body = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(body?.message || `Request failed (${res.status})`);
  }

  return body as T;
}

export { API_BASE };
