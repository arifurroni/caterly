"use client";

/**
 * "My bookings" page: status-filtered table + payment history tabs.
 * Filtering happens client-side on top of the customer's own list.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { useMyBookings, usePackageSummaries } from "@/hooks/use-bookings";
import { formatMoney } from "@/lib/booking-utils";
import type { Booking, BookingStatus } from "@/lib/booking-api";
import BookingsTable from "@/components/dashboard/bookings-table";
import PaymentHistory from "@/components/dashboard/payment-history";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type Filter = "All" | BookingStatus;
const FILTERS: Filter[] = ["All", "Pending", "Confirmed", "Cancelled"];

export function BookingsSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-label="Loading bookings">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-8 w-72" />
      <Skeleton className="h-64 rounded-2xl" />
      <span className="sr-only">Loading bookings</span>
    </div>
  );
}

export default function BookingsView() {
  const { bookings, loading, error, reload } = useMyBookings();
  const [filter, setFilter] = useState<Filter>("All");

  const packageIds = useMemo(
    () =>
      (bookings ?? []).map((b) =>
        typeof b.packageId === "string" ? b.packageId : ""
      ),
    [bookings]
  );
  const summaries = usePackageSummaries(packageIds);

  const filtered = useMemo(() => {
    const list = bookings ?? [];
    return filter === "All"
      ? list
      : list.filter((b: Booking) => b.bookingStatus === filter);
  }, [bookings, filter]);

  if (loading) return <BookingsSkeleton />;

  if (error) {
    return (
      <ErrorState
        title="Couldn't load your bookings"
        message={error}
        onRetry={reload}
      />
    );
  }

  const all = bookings ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-heading sm:text-3xl">
            My bookings
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {all.length} booking{all.length === 1 ? "" : "s"} on your account
          </p>
        </div>
        <Button
          variant="outline"
          render={<Link href="/packages" />}
          className="rounded-full border-brand/30 text-brand hover:bg-muted hover:text-brand"
        >
          Book another package
        </Button>
      </div>

      <Tabs defaultValue="bookings">
        <TabsList>
          <TabsTrigger value="bookings">Bookings</TabsTrigger>
          <TabsTrigger value="payments">Payment history</TabsTrigger>
        </TabsList>

        <TabsContent value="bookings" className="space-y-4">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
            {FILTERS.map((f) => (
              <Button
                key={f}
                size="sm"
                variant={filter === f ? "default" : "outline"}
                className="rounded-full"
                onClick={() => setFilter(f)}
                aria-pressed={filter === f}
              >
                {f}
                {f !== "All" ? (
                  <span className="ml-1.5 text-xs opacity-70">
                    {all.filter((b) => b.bookingStatus === f).length}
                  </span>
                ) : null}
              </Button>
            ))}
          </div>

          {all.length === 0 ? (
            <EmptyState
              title="No bookings yet"
              message="You haven't booked a catering package yet. Browse the packages to get started."
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              title={`No ${filter.toLowerCase()} bookings`}
              message="Try a different status filter."
            />
          ) : (
            <BookingsTable
              bookings={filtered}
              summaries={summaries}
              onChanged={reload}
            />
          )}
        </TabsContent>

        <TabsContent value="payments" className="space-y-4">
          {all.length === 0 ? (
            <EmptyState
              title="No payment history"
              message="Payments will appear here once you have bookings."
            />
          ) : (
            <>
              <p className="text-sm text-muted-foreground">
                Lifetime paid:{" "}
                <span className="font-medium text-heading">
                  {formatMoney(
                    all
                      .filter((b) => b.paymentStatus === "Paid")
                      .reduce((sum, b) => sum + b.totalAmount, 0)
                  )}
                </span>
              </p>
              <PaymentHistory bookings={all} summaries={summaries} />
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
