import { createAuthClient } from "better-auth/react";
import { jwtClient } from "better-auth/client/plugins";

// ONE auth client for the whole app.
// No `baseURL` needed: the client calls the same origin it runs on
// (our BetterAuth catch-all route at /api/auth/[...all]).
// Never use process.env in browser code - NEXT_PUBLIC_ vars only.
export const authClient = createAuthClient({
  plugins: [jwtClient()],
});

export const { signIn, signUp, signOut, useSession } = authClient;
