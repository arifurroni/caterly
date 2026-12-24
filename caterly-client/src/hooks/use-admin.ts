"use client";

/**
 * Client-side data hooks for the admin dashboard.
 *
 * Same pattern as hooks/use-manager.ts (shared useAsync): fetch inside
 * the effect, cancellation flag, setState only from async callbacks,
 * manual `reload()` after mutations. Filters are passed in by the view
 * and become part of the fetch deps, so search/filter changes refetch
 * from the backend (the backend does the filtering, not the client).
 */
import { useEffect, useState } from "react";
import { useAsync } from "@/hooks/use-manager";
import {
  fetchAdminBookings,
  fetchAdminOverview,
  fetchAdminPackages,
  fetchAdminTransactions,
  fetchAdminUsers,
  type AdminBookingsQuery,
  type AdminOverview,
  type AdminPackagesQuery,
  type AdminTransactionsQuery,
  type AdminUser,
  type AdminUsersQuery,
} from "@/lib/admin-api";

/**
 * Debounce a rapidly-changing value (e.g. a search input) by `delay`
 * ms so we only hit the API after typing pauses. 300ms everywhere.
 */
export function useDebounced<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

/** Platform statistics for the admin overview. */
export function useAdminOverview() {
  return useAsync<AdminOverview>(() => fetchAdminOverview(), []);
}

/** Users matching role/status/search (server-side filtering). */
export function useAdminUsers(query: AdminUsersQuery) {
  const { role, status, search } = query;
  return useAsync<AdminUser[]>(() => fetchAdminUsers({ role, status, search }), [
    role,
    status,
    search,
  ]);
}

/** Every package incl. drafts (server-side search/category/status). */
export function useAdminPackages(query: AdminPackagesQuery) {
  const { search, category, status } = query;
  return useAsync(
    () => fetchAdminPackages({ search, category, status }),
    [search, category, status]
  );
}

/** Every booking (server-side status filter + search). */
export function useAdminBookings(query: AdminBookingsQuery) {
  const { status, search } = query;
  return useAsync(() => fetchAdminBookings({ status, search }), [status, search]);
}

/** Payments platform-wide + global totals (server-side filters). */
export function useAdminTransactions(query: AdminTransactionsQuery) {
  const { paymentStatus, search } = query;
  return useAsync(
    () => fetchAdminTransactions({ paymentStatus, search }),
    [paymentStatus, search]
  );
}

/** Re-export for admin views that need the shared loader type. */
export { useAsync };
