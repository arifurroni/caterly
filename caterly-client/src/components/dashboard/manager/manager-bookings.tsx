"use client";

/**
 * Booking requests for the manager's own packages: filter by status,
 * accept (confirm) or reject pending requests through confirmation
 * dialogs. Amounts are display-only - the backend owns prices, and
 * only the backend authorizes status transitions (409/403 come back
 * as toast errors if something changed underneath).
 */
import { useMemo, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { useManagerBookings } from "@/hooks/use-manager";
import {
  acceptBookingRequest,
  rejectBookingRequest,
  type ManagerBooking,
} from "@/lib/manager-api";
import { formatDate, formatEventType, formatMoney } from "@/lib/booking-utils";
import {
  BookingStatusBadge,
  EventStatusBadge,
} from "@/components/dashboard/status-badge";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { toast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type Filter = "All" | "Pending" | "Confirmed" | "Cancelled";
const FILTERS: Filter[] = ["All", "Pending", "Confirmed", "Cancelled"];

export function ManagerBookingsSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-label="Loading booking requests">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-8 w-72" />
      <Skeleton className="h-64 rounded-2xl" />
      <span className="sr-only">Loading booking requests</span>
    </div>
  );
}

export default function ManagerBookings() {
  const { data: bookings, loading, error, reload } = useManagerBookings();
  const [filter, setFilter] = useState<Filter>("All");
  const [target, setTarget] = useState<ManagerBooking | null>(null);
  const [mode, setMode] = useState<"accept" | "reject">("accept");
  const [busy, setBusy] = useState(false);

  const all = useMemo(() => bookings ?? [], [bookings]);
  const filtered = useMemo(
    () =>
      filter === "All"
        ? all
        : all.filter((b) => b.bookingStatus === filter),
    [all, filter]
  );

  const openAction = (booking: ManagerBooking, action: "accept" | "reject") => {
    setTarget(booking);
    setMode(action);
  };

  const handleAction = async () => {
    if (!target || busy) return;
    setBusy(true);
    try {
      if (mode === "accept") {
        await acceptBookingRequest(target._id);
        toast.add({
          type: "success",
          title: "Request accepted",
          description: `The booking for ${target.customer.name} is now confirmed.`,
        });
      } else {
        await rejectBookingRequest(target._id);
        toast.add({
          type: "success",
          title: "Request rejected",
          description: `The booking request from ${target.customer.name} has been rejected.`,
        });
      }
      setTarget(null);
      reload();
    } catch (err) {
      toast.add({
        type: "error",
        title: mode === "accept" ? "Couldn't accept request" : "Couldn't reject request",
        description: err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <ManagerBookingsSkeleton />;

  if (error) {
    return (
      <ErrorState
        title="Couldn't load booking requests"
        message={error}
        onRetry={reload}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-heading sm:text-3xl">
            Booking requests
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {all.length} request{all.length === 1 ? "" : "s"} across your packages
          </p>
        </div>
        <p className="rounded-full border border-border bg-muted/50 px-3 py-1 text-xs text-muted-foreground">
          Amounts come from the package price and can&apos;t be edited here
        </p>
      </div>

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
          title="No booking requests yet"
          message="When customers book one of your packages, their requests appear here."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={`No ${filter.toLowerCase()} requests`}
          message="Try a different status filter."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Customer</TableHead>
                <TableHead>Package</TableHead>
                <TableHead className="hidden md:table-cell">Event date</TableHead>
                <TableHead className="hidden lg:table-cell">Guests</TableHead>
                <TableHead className="hidden sm:table-cell">Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((booking) => (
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
                      {formatEventType(booking.eventType)}
                      <span className="sm:hidden">
                        {" · "}
                        {formatDate(booking.eventDate)} ·{" "}
                        {formatMoney(booking.totalAmount)}
                      </span>
                    </p>
                  </TableCell>
                  <TableCell className="hidden whitespace-nowrap text-muted-foreground md:table-cell">
                    {formatDate(booking.eventDate)}
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground lg:table-cell">
                    {booking.guestCount}
                  </TableCell>
                  <TableCell className="hidden font-medium sm:table-cell">
                    {formatMoney(booking.totalAmount)}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col items-start gap-1">
                      <BookingStatusBadge status={booking.bookingStatus} />
                      {booking.eventStatus ? (
                        <EventStatusBadge status={booking.eventStatus} />
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      {booking.bookingStatus === "Pending" ? (
                        <>
                          <Button
                            size="sm"
                            onClick={() => openAction(booking, "accept")}
                            aria-label={`Accept request from ${booking.customer.name}`}
                          >
                            <CheckCircle2 className="mr-1 size-3.5" aria-hidden />
                            Accept
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive"
                            onClick={() => openAction(booking, "reject")}
                            aria-label={`Reject request from ${booking.customer.name}`}
                          >
                            <XCircle className="mr-1 size-3.5" aria-hidden />
                            Reject
                          </Button>
                        </>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          {booking.bookingStatus === "Cancelled"
                            ? "Closed"
                            : "Confirmed"}
                        </span>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Accept / reject confirmation */}
      <AlertDialog
        open={target !== null}
        onOpenChange={(open) => {
          if (!open && !busy) setTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {mode === "accept" ? "Accept this request?" : "Reject this request?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {target
                ? mode === "accept"
                  ? `${target.customer.name}'s booking for ${formatDate(
                      target.eventDate
                    )} (${formatMoney(
                      target.totalAmount
                    )}) will be confirmed and the event workflow starts.`
                  : `${target.customer.name}'s booking request will be rejected. This cannot be undone.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => setTarget(null)}
            >
              Cancel
            </Button>
            <Button
              variant={mode === "accept" ? "default" : "destructive"}
              disabled={busy}
              onClick={handleAction}
            >
              {busy
                ? mode === "accept"
                  ? "Accepting…"
                  : "Rejecting…"
                : mode === "accept"
                  ? "Yes, accept it"
                  : "Yes, reject it"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
