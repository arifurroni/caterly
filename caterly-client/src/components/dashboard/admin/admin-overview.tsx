"use client";

/**
 * Admin platform overview: real statistics from GET /api/admin/overview
 * (users, packages, bookings, categories, revenue) + the latest
 * bookings across the whole platform. Nothing here is hardcoded -
 * every number comes from the backend aggregations.
 */
import {
  CalendarCheck2,
  CalendarX2,
  CheckCircle2,
  ChefHat,
  DollarSign,
  Package,
  Tags,
  User,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";
import { useAdminOverview } from "@/hooks/use-admin";
import { formatDate, formatMoney } from "@/lib/booking-utils";
import { StatCard } from "@/components/dashboard/stat-card";
import {
  BookingsPerManagerChart,
  MonthlyRevenueChart,
  PopularPackagesChart,
  StatusDistributionChart,
} from "@/components/dashboard/analytics-charts";
import {
  BookingStatusBadge,
  EventStatusBadge,
  PaymentStatusBadge,
} from "@/components/dashboard/status-badge";
import { ErrorState } from "@/components/shared/states";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function AdminOverviewSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-label="Loading platform overview">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-8 w-72" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 w-full rounded-xl" />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={`b-${i}`} className="h-28 w-full rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-64 w-full rounded-2xl" />
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-64 rounded-2xl lg:col-span-2" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-64 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
      <span className="sr-only">Loading platform overview</span>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
      {children}
    </h2>
  );
}

export default function AdminOverview() {
  const { data: overview, loading, error, reload } = useAdminOverview();

  if (loading) return <AdminOverviewSkeleton />;

  if (error || !overview) {
    return (
      <ErrorState
        title="Couldn't load platform statistics"
        message={error ?? "The admin overview is unavailable."}
        onRetry={reload}
      />
    );
  }

  const {
    users,
    packages,
    bookings,
    revenue,
    categories,
    recentBookings,
    statusDistribution,
    monthlyRevenue,
    popularPackages,
    managers,
  } = overview;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold text-heading sm:text-3xl">
          Platform overview
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Live statistics across every user, package, booking and payment on Caterly.
        </p>
      </div>

      {/* --- users --- */}
      <section className="space-y-3">
        <SectionTitle>Users</SectionTitle>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard
            label="Total users"
            value={users.total}
            hint={`${users.active} active · ${users.inactive} deactivated`}
            icon={Users}
          />
          <StatCard label="Customers" value={users.customers} icon={User} />
          <StatCard label="Managers" value={users.managers} icon={ChefHat} />
          <StatCard label="Admins" value={users.admins} icon={User} />
        </div>
      </section>

      {/* --- catalogue --- */}
      <section className="space-y-3">
        <SectionTitle>Catalogue</SectionTitle>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard
            label="Packages"
            value={packages.total}
            hint={`${packages.published} published · ${packages.drafts} draft${
              packages.drafts === 1 ? "" : "s"
            }`}
            icon={Package}
          />
          <StatCard label="Published" value={packages.published} icon={CheckCircle2} />
          <StatCard label="Drafts" value={packages.drafts} icon={XCircle} />
          <StatCard label="Categories" value={categories} icon={Tags} />
        </div>
      </section>

      {/* --- bookings --- */}
      <section className="space-y-3">
        <SectionTitle>Bookings</SectionTitle>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          <StatCard
            label="Total bookings"
            value={bookings.total}
            hint={`${bookings.completed} event${
              bookings.completed === 1 ? "" : "s"
            } completed`}
            icon={CalendarCheck2}
          />
          <StatCard label="Pending" value={bookings.pending} icon={Wallet} />
          <StatCard label="Confirmed" value={bookings.confirmed} icon={CheckCircle2} />
          <StatCard label="Cancelled" value={bookings.cancelled} icon={CalendarX2} />
          <StatCard label="Completed" value={bookings.completed} icon={CheckCircle2} />
        </div>
      </section>

      {/* --- revenue --- */}
      <section className="space-y-3">
        <SectionTitle>Revenue</SectionTitle>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard
            label="Booked (all active)"
            value={formatMoney(revenue.gross)}
            hint="Non-cancelled bookings"
            icon={DollarSign}
          />
          <StatCard
            label="Collected"
            value={formatMoney(revenue.collected)}
            hint="Marked as paid"
            icon={Wallet}
          />
          <StatCard
            label="Outstanding"
            value={formatMoney(revenue.outstanding)}
            hint="Confirmed, awaiting payment"
            icon={DollarSign}
          />
          <StatCard
            label="Awaiting collection"
            value={formatMoney(revenue.awaitingTotal)}
            hint={`${revenue.awaitingCount} completed event${
              revenue.awaitingCount === 1 ? "" : "s"
            } unpaid`}
            icon={Wallet}
          />
        </div>
      </section>

      {/* --- aggregation analytics (computed by MongoDB on the backend) --- */}
      <section className="space-y-3">
        <SectionTitle>Analytics</SectionTitle>
        <div className="grid gap-4 lg:grid-cols-3">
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
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle>Bookings per manager</CardTitle>
            </CardHeader>
            <CardContent>
              <BookingsPerManagerChart data={managers} />
            </CardContent>
          </Card>
          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle>Most popular packages</CardTitle>
            </CardHeader>
            <CardContent>
              <PopularPackagesChart data={popularPackages} />
            </CardContent>
          </Card>
        </div>
      </section>

      {/* --- recent bookings --- */}
      <section className="space-y-3">
        <SectionTitle>Latest bookings</SectionTitle>
        {recentBookings.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border bg-card px-6 py-10 text-center text-sm text-muted-foreground">
            No bookings yet - they will appear here as soon as customers book.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Customer</TableHead>
                  <TableHead>Package</TableHead>
                  <TableHead className="hidden md:table-cell">Event date</TableHead>
                  <TableHead className="hidden sm:table-cell">Amount</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentBookings.map((booking) => (
                  <TableRow key={booking._id}>
                    <TableCell>
                      <p className="font-medium text-heading">{booking.customer.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {booking.customer.email}
                      </p>
                    </TableCell>
                    <TableCell>
                      <p className="font-medium text-heading">{booking.package.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(booking.eventDate)}
                        <span className="sm:hidden">
                          {" · "}
                          {formatMoney(booking.totalAmount)}
                        </span>
                      </p>
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-muted-foreground md:table-cell">
                      {formatDate(booking.eventDate)}
                    </TableCell>
                    <TableCell className="hidden font-medium sm:table-cell">
                      {formatMoney(booking.totalAmount)}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col items-start gap-1">
                        <div className="flex flex-wrap gap-1">
                          <BookingStatusBadge status={booking.bookingStatus} />
                          <PaymentStatusBadge status={booking.paymentStatus} />
                        </div>
                        {booking.eventStatus ? (
                          <EventStatusBadge status={booking.eventStatus} />
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </div>
  );
}
