"use client";

/**
 * Customer dashboard home: greeting, 5 KPI stats and recent bookings.
 * All numbers are computed from the customer's own booking list.
 */
import Link from "next/link";
import { useMemo } from "react";
import {
  ArrowRight,
  CalendarCheck,
  CalendarClock,
  CircleCheckBig,
  Clock3,
  Wallet,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { useMyBookings, usePackageSummaries } from "@/hooks/use-bookings";
import {
  computeDashboardStats,
  formatDate,
  formatEventType,
  formatMoney,
} from "@/lib/booking-utils";
import { StatCard } from "@/components/dashboard/stat-card";
import { BookingStatusBadge } from "@/components/dashboard/status-badge";
import {
  EmptyState,
  ErrorState,
} from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function OverviewSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading dashboard">
      <Skeleton className="h-9 w-64" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-2xl" />
      <span className="sr-only">Loading dashboard</span>
    </div>
  );
}

export default function DashboardOverview() {
  const { data: session } = authClient.useSession();
  const { bookings, loading, error, reload } = useMyBookings();

  const packageIds = useMemo(
    () =>
      (bookings ?? []).map((b) =>
        typeof b.packageId === "string" ? b.packageId : ""
      ),
    [bookings]
  );
  const summaries = usePackageSummaries(packageIds);
  const stats = useMemo(
    () => computeDashboardStats(bookings ?? []),
    [bookings]
  );

  if (loading) return <OverviewSkeleton />;

  if (error) {
    return (
      <ErrorState
        title="Couldn't load your dashboard"
        message={error}
        onRetry={reload}
      />
    );
  }

  const recent = (bookings ?? []).slice(0, 5);
  const firstName = session?.user?.name?.split(" ")[0] || "there";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-heading sm:text-3xl">
          Welcome back, {firstName}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground sm:text-base">
          Here is a snapshot of your catering bookings.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard
          label="Total bookings"
          value={stats.totalBookings}
          icon={CalendarCheck}
        />
        <StatCard
          label="Pending requests"
          value={stats.pending}
          hint="Awaiting manager action"
          icon={Clock3}
        />
        <StatCard
          label="Confirmed"
          value={stats.confirmed}
          hint="Status confirmed"
          icon={CircleCheckBig}
        />
        <StatCard
          label="Completed events"
          value={stats.completed}
          hint="Events already held"
          icon={CalendarClock}
        />
        <StatCard
          label="Total amount paid"
          value={formatMoney(stats.totalPaid)}
          icon={Wallet}
        />
      </div>

      <Card className="rounded-2xl">
        <CardHeader className="flex-row items-center justify-between gap-2">
          <CardTitle>Recent bookings</CardTitle>
          <Button
            variant="ghost"
            size="sm"
            render={<Link href="/dashboard/customer/bookings" />}
            className="text-brand hover:text-brand"
          >
            View all
            <ArrowRight className="ml-1 size-4" aria-hidden />
          </Button>
        </CardHeader>
        <CardContent>
          {recent.length === 0 ? (
            <EmptyState
              title="No bookings yet"
              message="When you book a catering package, it will show up here."
            />
          ) : (
            <ul className="divide-y divide-border">
              {recent.map((booking) => {
                const packageId =
                  typeof booking.packageId === "string" ? booking.packageId : "";
                const name = summaries[packageId]?.name ?? "Catering package";

                return (
                  <li key={booking._id}>
                    <Link
                      href={`/dashboard/customer/bookings/${booking._id}`}
                      className="flex items-center justify-between gap-3 py-3 transition-colors hover:bg-muted/40 sm:px-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-heading">
                          {name}
                        </p>
                        <p className="text-xs text-muted-foreground sm:text-sm">
                          {formatEventType(booking.eventType)} ·{" "}
                          {formatDate(booking.eventDate)} ·{" "}
                          <span className="sm:hidden">
                            {formatMoney(booking.totalAmount)} ·{" "}
                          </span>
                          {booking.guestCount} guests
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="hidden font-medium sm:block">
                          {formatMoney(booking.totalAmount)}
                        </span>
                        <BookingStatusBadge status={booking.bookingStatus} />
                        <ArrowRight
                          className="hidden size-4 text-muted-foreground sm:block"
                          aria-hidden
                        />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
