"use client";

/**
 * Client-side data hooks for the manager dashboard.
 *
 * Every hook follows the use-bookings pattern: fetch inside the effect,
 * keep a cancellation flag, only ever call setState from an async
 * callback (never synchronously in the effect body), and expose a
 * manual `reload()` so views can refresh after a mutation.
 *
 * Authorization is NOT done here - the backend scopes every response
 * to the caller's own packages/bookings; these hooks just render it.
 */
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import {
  fetchBusinessProfile,
  fetchManagerBookings,
  fetchManagerOverview,
  fetchManagerPackages,
  fetchManagerPayments,
  type BusinessProfile,
  type ManagerBooking,
  type ManagerOverview,
  type ManagerPayments,
} from "@/lib/manager-api";
import type { CateringPackage } from "@/lib/packages-api";

interface AsyncState<T> {
  loading: boolean;
  data: T | null;
  error: string | null;
}

/**
 * Shared async data loader (exported so use-admin.ts can reuse it).
 * Fetch inside the effect, keep a cancellation flag, only ever call
 * setState from an async callback, expose a manual `reload()`.
 */
export function useAsync<T>(
  fetcher: () => Promise<T>,
  deps: unknown[],
  enabled = true
): AsyncState<T> & { reload: () => void } {
  const [state, setState] = useState<AsyncState<T>>({
    loading: true,
    data: null,
    error: null,
  });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    fetcher()
      .then((data) => {
        if (cancelled) return;
        setState({ loading: false, data, error: null });
      })
      .catch((err: Error) => {
        if (cancelled) return;
        setState({
          loading: false,
          data: null,
          error: err.message || "Could not load this view",
        });
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reloadKey, enabled]);

  const reload = () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    setReloadKey((k) => k + 1);
  };

  return { ...state, reload };
}

/** Dashboard statistics + revenue for the caller's own packages. */
export function useManagerOverview() {
  return useAsync<ManagerOverview>(() => fetchManagerOverview(), []);
}

/** All booking requests for the caller's own packages (client filters). */
export function useManagerBookings() {
  return useAsync<ManagerBooking[]>(() => fetchManagerBookings(), []);
}

/** Completed bookings awaiting payment + payment history + totals. */
export function useManagerPayments() {
  return useAsync<ManagerPayments>(() => fetchManagerPayments(), []);
}

/** The caller's own packages, including drafts. Waits for the session. */
export function useManagerPackages() {
  const { data: session, isPending } = authClient.useSession();
  const userId = session?.user?.id ?? null;

  return useAsync<CateringPackage[]>(
    () => fetchManagerPackages(userId as string),
    [userId],
    Boolean(userId) && !isPending
  );
}

/** The caller's own business profile (GET/PATCH /api/auth/profile). */
export function useBusinessProfile() {
  const { data: session, isPending } = authClient.useSession();
  const signedIn = Boolean(session) && !isPending;

  return useAsync<BusinessProfile>(() => fetchBusinessProfile(), [], signedIn);
}
