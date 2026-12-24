"use client";

/**
 * Client-side data hooks for the customer dashboard.
 *
 * - useMyBookings / useMyBooking: fetch from /api/bookings with the
 *   customer's JWT and (defensively) keep only bookings whose
 *   customerId matches the logged-in user, so a manager/admin session
 *   can never see other people's bookings in the customer dashboard.
 * - usePackageSummaries: resolves booking.packageId -> name/slug/price
 *   using the public packages API (bookings store only the id).
 *
 * All setState happens inside async callbacks (never synchronously in
 * the effect body) to keep react-hooks/set-state-in-effect happy.
 */
import { useEffect, useMemo, useState } from "react";
import { authClient } from "@/lib/auth-client";
import {
  fetchBooking,
  fetchBookings,
  type Booking,
} from "@/lib/booking-api";
import { fetchPackage } from "@/lib/packages-api";

interface BookingsState {
  loading: boolean;
  bookings: Booking[] | null;
  error: string | null;
}

/** The logged-in user's own bookings, with manual reload support. */
export function useMyBookings(): BookingsState & { reload: () => void } {
  const { data: session } = authClient.useSession();
  const userId = session?.user?.id ?? null;
  const [state, setState] = useState<BookingsState>({
    loading: true,
    bookings: null,
    error: null,
  });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!userId) return; // no session - the shell redirects to /login
    let cancelled = false;

    fetchBookings()
      .then((all) => {
        if (cancelled) return;
        setState({
          loading: false,
          bookings: all.filter((b) => b.customerId === userId),
          error: null,
        });
      })
      .catch((err: Error) => {
        if (cancelled) return;
        setState({
          loading: false,
          bookings: null,
          error: err.message || "Could not load your bookings",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [userId, reloadKey]);

  const reload = () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    setReloadKey((k) => k + 1);
  };

  return { ...state, reload };
}

/** A single booking the logged-in user is allowed to view. */
export function useMyBooking(
  id: string
): BookingsState & { booking: Booking | null; reload: () => void } {
  const { data: session } = authClient.useSession();
  const userId = session?.user?.id ?? null;
  const [state, setState] = useState<BookingsState>({
    loading: true,
    bookings: null,
    error: null,
  });
  const [booking, setBooking] = useState<Booking | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!userId || !id) return;
    let cancelled = false;

    fetchBooking(id)
      .then((found) => {
        if (cancelled) return;
        if (found.customerId !== userId) {
          setBooking(null);
          setState({
            loading: false,
            bookings: null,
            error: "You are not allowed to access this booking",
          });
          return;
        }
        setBooking(found);
        setState({ loading: false, bookings: null, error: null });
      })
      .catch((err: Error) => {
        if (cancelled) return;
        setBooking(null);
        setState({
          loading: false,
          bookings: null,
          error: err.message || "Could not load this booking",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [userId, id, reloadKey]);

  const reload = () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    setReloadKey((k) => k + 1);
  };

  return { ...state, booking, reload };
}

export interface PackageSummary {
  name: string;
  slug: string;
  pricePerPerson: number;
}

/**
 * Resolve a set of package ids to display info via the public
 * packages API. Returns Record<packageId, summary>; unknown/deleted
 * packages are simply absent (callers show a fallback).
 */
export function usePackageSummaries(
  ids: string[]
): Record<string, PackageSummary> {
  const key = useMemo(() => [...new Set(ids.filter(Boolean))].join(","), [ids]);
  const [summaries, setSummaries] = useState<Record<string, PackageSummary>>(
    {}
  );

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    const list = key.split(",");

    Promise.all(list.map((id) => fetchPackage(id).catch(() => null)))
      .then((packages) => {
        if (cancelled) return;
        const map: Record<string, PackageSummary> = {};
        for (const pkg of packages) {
          if (pkg) {
            map[pkg._id] = {
              name: pkg.name,
              slug: pkg.slug,
              pricePerPerson: pkg.pricePerPerson,
            };
          }
        }
        setSummaries(map);
      })
      .catch(() => {
        /* keep whatever we already have - names degrade to fallback */
      });

    return () => {
      cancelled = true;
    };
  }, [key]);

  return summaries;
}
