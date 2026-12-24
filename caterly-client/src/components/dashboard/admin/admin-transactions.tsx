"use client";

/**
 * Admin transactions view: platform-wide payments (one row per
 * booking) with global totals from GET /api/admin/transactions
 * (gross / paid / outstanding / failed, aggregated server-side), a
 * paymentStatus filter (Pending / Paid / Failed) and a debounced
 * search (customer, package, location or event type).
 *
 * Read-only monitoring - marking payments is the manager flow on the
 * existing booking endpoints, not something the admin screen does.
 */
import { useMemo, useState } from "react";
import { useAdminTransactions, useDebounced } from "@/hooks/use-admin";
import { formatDate, formatMoney } from "@/lib/booking-utils";
import { StatCard } from "@/components/dashboard/stat-card";
import {
  BookingStatusBadge,
  PaymentStatusBadge,
} from "@/components/dashboard/status-badge";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AlertTriangle, CheckCircle2, DollarSign, Wallet } from "lucide-react";
import type { PaymentStatus } from "@/lib/booking-api";

type StatusFilter = "All" | PaymentStatus;
const STATUS_FILTERS: StatusFilter[] = ["All", "Pending", "Paid", "Failed"];

export function AdminTransactionsSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-label="Loading transactions">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-8 w-72" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 w-full rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-72 rounded-2xl" />
      <span className="sr-only">Loading transactions</span>
    </div>
  );
}

export default function AdminTransactions() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounced(search);
  const [status, setStatus] = useState<StatusFilter>("All");

  const { data, loading, error, reload } = useAdminTransactions({
    paymentStatus: status === "All" ? undefined : status,
    search: debouncedSearch.trim() || undefined,
  });

  const rows = useMemo(() => data?.transactions ?? [], [data]);
  const totals = data?.totals;
  const hasFilters = status !== "All" || debouncedSearch.trim() !== "";

  if (loading) return <AdminTransactionsSkeleton />;

  if (error || !data || !totals) {
    return (
      <ErrorState
        title="Couldn't load transactions"
        message={error ?? "The transactions view is unavailable."}
        onRetry={reload}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-heading sm:text-3xl">
          Transactions
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Payment monitoring across the whole platform - totals are aggregated on the
          server and exclude cancelled bookings.
        </p>
      </div>

      {/* --- global totals --- */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Booked (all active)"
          value={formatMoney(totals.gross.total)}
          hint={`${totals.gross.count} booking${totals.gross.count === 1 ? "" : "s"}`}
          icon={DollarSign}
        />
        <StatCard
          label="Collected"
          value={formatMoney(totals.paid.total)}
          hint={`${totals.paid.count} paid`}
          icon={CheckCircle2}
        />
        <StatCard
          label="Outstanding"
          value={formatMoney(totals.outstanding.total)}
          hint={`${totals.outstanding.count} awaiting payment`}
          icon={Wallet}
        />
        <StatCard
          label="Failed"
          value={formatMoney(totals.failed.total)}
          hint={`${totals.failed.count} failed`}
          icon={AlertTriangle}
        />
      </div>

      {/* --- search + payment status filter (server-side) --- */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer, package, location…"
            aria-label="Search transactions"
          />
          {search ? (
            <button
              type="button"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              ✕
            </button>
          ) : null}
        </div>
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Filter by payment status"
        >
          {STATUS_FILTERS.map((f) => (
            <Button
              key={f}
              size="sm"
              variant={status === f ? "default" : "outline"}
              className="rounded-full"
              onClick={() => setStatus(f)}
              aria-pressed={status === f}
            >
              {f}
            </Button>
          ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title={hasFilters ? "No matching transactions" : "No transactions yet"}
          message={
            hasFilters
              ? "Try a different search term or payment status filter."
              : "Payments appear here as soon as customers book."
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Customer</TableHead>
                <TableHead>Package</TableHead>
                <TableHead className="hidden md:table-cell">Booked</TableHead>
                <TableHead className="hidden sm:table-cell">Amount</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead className="hidden lg:table-cell">Booking</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row._id}>
                  <TableCell>
                    <p className="font-medium text-heading">{row.customer.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {row.customer.email}
                    </p>
                  </TableCell>
                  <TableCell>
                    <p className="font-medium text-heading">{row.package.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(row.eventDate)}
                      <span className="sm:hidden">
                        {" · "}
                        {formatMoney(row.totalAmount)}
                      </span>
                    </p>
                  </TableCell>
                  <TableCell className="hidden whitespace-nowrap text-muted-foreground md:table-cell">
                    {formatDate(row.createdAt)}
                  </TableCell>
                  <TableCell className="hidden font-medium sm:table-cell">
                    {formatMoney(row.totalAmount)}
                  </TableCell>
                  <TableCell>
                    <PaymentStatusBadge status={row.paymentStatus} />
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <BookingStatusBadge status={row.bookingStatus} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
