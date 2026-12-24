"use client";

/**
 * Manager dashboard home: business KPIs, revenue overview, event
 * pipeline and the latest booking requests. Every number comes from
 * GET /api/manager/overview - computed by the backend for the
 * manager's own packages/bookings.
 */
import Link from "next/link";
import { ArrowRight, CalendarClock, CircleCheckBig, Clock3, Package, Wallet } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { useManagerOverview } from "@/hooks/use-manager";
import { formatDate, formatMoney } from "@/lib/booking-utils";
import { StatCard } from "@/components/dashboard/stat-card";
import {
  MonthlyRevenueChart,
  PopularPackagesChart,
  StatusDistributionChart,
} from "@/components/dashboard/analytics-charts";
import {
  BookingStatusBadge,
  EventStatusBadge,
} from "@/components/dashboard/status-badge";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const PIPELINE = [
  { key: "Confirmed" },
  { key: "Preparation" },
  { key: "InProgress" },
  { key: "Completed" },
] as const;

export function ManagerOverviewSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading dashboard">
      <Skeleton className="h-9 w-64" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-56 rounded-2xl" />
        <Skeleton className="h-56 rounded-2xl" />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-64 rounded-2xl lg:col-span-2" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
      <Skeleton className="h-64 rounded-2xl" />
      <Skeleton className="h-72 rounded-2xl" />
      <span className="sr-only">Loading dashboard</span>
    </div>
  );
}

export default function ManagerOverview() {
  const { data: session } = authClient.useSession();
  const { data: overview, loading, error, reload } = useManagerOverview();

  if (loading) return <ManagerOverviewSkeleton />;

  if (error || !overview) {
    return (
      <ErrorState
        title="Couldn't load your dashboard"
        message={error ?? "Something went wrong while loading the overview."}
        onRetry={reload}
      />
    );
  }

  const { stats, revenue, recentRequests, statusDistribution, monthlyRevenue, popularPackages } =
    overview;
  const firstName = session?.user?.name?.split(" ")[0] || "there";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-heading sm:text-3xl">
          Welcome back, {firstName}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground sm:text-base">
          Here is a snapshot of your catering business.
        </p>
      </div>

      {/* KPI tiles */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard
          label="Total packages"
          value={stats.totalPackages}
          hint={`${stats.publishedPackages} published`}
          icon={Package}
        />
        <StatCard
          label="Pending requests"
          value={stats.pendingRequests}
          hint="Waiting for your response"
          icon={Clock3}
        />
        <StatCard
          label="Confirmed events"
          value={stats.confirmedEvents}
          hint="Booked and confirmed"
          icon={CalendarClock}
        />
        <StatCard
          label="Completed events"
          value={stats.events.Completed}
          hint="Events already delivered"
          icon={CircleCheckBig}
        />
        <StatCard
          label="Awaiting payment"
          value={stats.awaitingPaymentCount}
          hint="Completed, not yet paid"
          icon={Wallet}
        />
      </div>

      {/* Revenue + event pipeline */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle>Revenue overview</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-xl bg-muted/50 p-4">
                <dt className="text-xs text-muted-foreground">Booked value</dt>
                <dd className="mt-1 text-xl font-semibold text-heading">
                  {formatMoney(revenue.booked)}
                </dd>
                <p className="mt-1 text-xs text-muted-foreground">
                  All non-cancelled bookings
                </p>
              </div>
              <div className="rounded-xl bg-emerald-50 p-4">
                <dt className="text-xs text-emerald-700">Collected</dt>
                <dd className="mt-1 text-xl font-semibold text-emerald-700">
                  {formatMoney(revenue.collected)}
                </dd>
                <p className="mt-1 text-xs text-emerald-600">
                  Payments recorded as Paid
                </p>
              </div>
              <div className="rounded-xl bg-amber-50 p-4">
                <dt className="text-xs text-amber-700">Outstanding</dt>
                <dd className="mt-1 text-xl font-semibold text-amber-700">
                  {formatMoney(revenue.outstanding)}
                </dd>
                <p className="mt-1 text-xs text-amber-600">
                  Confirmed, payment pending
                </p>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle>Event pipeline</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {PIPELINE.map(({ key }) => {
                const status = key as Parameters<typeof EventStatusBadge>[0]["status"];
                return (
                  <li
                    key={key}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-3"
                  >
                    <EventStatusBadge status={status} />
                    <span className="text-sm font-medium text-heading">
                      {stats.events[key]} event
                      {stats.events[key] === 1 ? "" : "s"}
                    </span>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Aggregation analytics: monthly revenue, status split, popular packages */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="rounded-2xl lg:col-span-2">
          <CardHeader>
            <CardTitle>Monthly revenue</CardTitle>
          </CardHeader>
          <CardContent>
            <MonthlyRevenueChart data={monthlyRevenue} />
          </CardContent>
        </Card>
        <Card className="rounded-2xl">
          <CardHeader>
            <CardTitle>Booking status</CardTitle>
          </CardHeader>
          <CardContent>
            <StatusDistributionChart data={statusDistribution} />
          </CardContent>
        </Card>
      </div>
      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle>Most popular packages</CardTitle>
        </CardHeader>
        <CardContent>
          <PopularPackagesChart data={popularPackages} />
        </CardContent>
      </Card>

      {/* Latest booking requests */}
      <Card className="rounded-2xl">
        <CardHeader className="flex-row items-center justify-between gap-2">
          <CardTitle>Latest booking requests</CardTitle>
          <Button
            variant="ghost"
            size="sm"
            render={<Link href="/dashboard/manager/bookings" />}
            className="text-brand hover:text-brand"
          >
            View all
            <ArrowRight className="ml-1 size-4" aria-hidden />
          </Button>
        </CardHeader>
        <CardContent>
          {recentRequests.length === 0 ? (
            <EmptyState
              title="No pending requests"
              message="New booking requests from customers will show up here."
            />
          ) : (
            <ul className="divide-y divide-border">
              {recentRequests.map((booking) => (
                <li
                  key={booking._id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 sm:px-2"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-heading">
                      {booking.customer.name}
                    </p>
                    <p className="truncate text-xs text-muted-foreground sm:text-sm">
                      {booking.package.name} · {formatDate(booking.eventDate)} ·{" "}
                      {booking.guestCount} guests ·{" "}
                      <span className="font-medium text-heading">
                        {formatMoney(booking.totalAmount)}
                      </span>
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <BookingStatusBadge status={booking.bookingStatus} />
                    <Button
                      variant="ghost"
                      size="sm"
                      render={
                        <Link href="/dashboard/manager/bookings" />
                      }
                      aria-label="Review booking requests"
                      className="text-brand hover:text-brand"
                    >
                      Review
                      <ArrowRight className="ml-1 size-3.5" aria-hidden />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
