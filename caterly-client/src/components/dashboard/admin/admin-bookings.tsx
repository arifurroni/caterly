"use client";

/**
 * Admin bookings view: EVERY booking on the platform with customer +
 * package display info, a server-side status filter (Pending /
 * Confirmed / Cancelled) and a debounced free-text search (customer,
 * package, location or event type - resolved by the backend).
 *
 * Read-only: status transitions stay with managers/customers through
 * the existing booking endpoints; the admin only monitors here.
 */
import { useMemo, useState } from "react";
import { useAdminBookings, useDebounced } from "@/hooks/use-admin";
import { formatDate, formatDateTime, formatEventType, formatMoney } from "@/lib/booking-utils";
import {
  BookingStatusBadge,
  EventStatusBadge,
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
import type { BookingStatus } from "@/lib/booking-api";

type StatusFilter = "All" | BookingStatus;
const STATUS_FILTERS: StatusFilter[] = ["All", "Pending", "Confirmed", "Cancelled"];

export function AdminBookingsSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-label="Loading bookings">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-8 w-72" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-72 rounded-2xl" />
      <span className="sr-only">Loading bookings</span>
    </div>
  );
}

export default function AdminBookings() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounced(search);
  const [status, setStatus] = useState<StatusFilter>("All");

  const { data: bookings, loading, error, reload } = useAdminBookings({
    status: status === "All" ? undefined : status,
    search: debouncedSearch.trim() || undefined,
  });

  const list = useMemo(() => bookings ?? [], [bookings]);
  const hasFilters = status !== "All" || debouncedSearch.trim() !== "";

  if (loading) return <AdminBookingsSkeleton />;

  if (error) {
    return (
      <ErrorState title="Couldn't load bookings" message={error} onRetry={reload} />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-heading sm:text-3xl">
          All bookings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {list.length} booking{list.length === 1 ? "" : "s"} matching the current filters
          · search by customer, package, location or event type
        </p>
      </div>

      {/* --- search + status filter (server-side) --- */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search bookings…"
            aria-label="Search bookings"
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
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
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

      {list.length === 0 ? (
        <EmptyState
          title={hasFilters ? "No matching bookings" : "No bookings yet"}
          message={
            hasFilters
              ? "Try a different search term or status filter."
              : "Bookings appear here as soon as customers place them."
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Customer</TableHead>
                <TableHead>Package</TableHead>
                <TableHead className="hidden md:table-cell">Event</TableHead>
                <TableHead className="hidden lg:table-cell">Location</TableHead>
                <TableHead className="hidden sm:table-cell">Amount</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.map((booking) => (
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
                  <TableCell className="hidden text-muted-foreground md:table-cell">
                    <p className="text-sm text-heading">
                      {formatEventType(booking.eventType)}
                    </p>
                    <p className="text-xs">{booking.guestCount} guests</p>
                  </TableCell>
                  <TableCell className="hidden max-w-48 truncate text-muted-foreground lg:table-cell">
                    {booking.eventLocation}
                  </TableCell>
                  <TableCell className="hidden font-medium sm:table-cell">
                    {formatMoney(booking.totalAmount)}
                    <span className="block text-xs font-normal text-muted-foreground">
                      booked {formatDateTime(booking.createdAt)}
                    </span>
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
    </div>
  );
}
