"use client";

/**
 * My-bookings table (responsive) with cancel action for pending
 * bookings. Cancel goes through a confirmation dialog, calls
 * PATCH /api/bookings/:id/cancel, toasts the result and asks the
 * parent to reload so every view stays in sync with the backend.
 */
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, XCircle } from "lucide-react";
import { toast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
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
import { cancelBooking, type Booking } from "@/lib/booking-api";
import {
  formatDate,
  formatEventType,
  formatMoney,
} from "@/lib/booking-utils";
import type { PackageSummary } from "@/hooks/use-bookings";
import {
  BookingStatusBadge,
  PaymentStatusBadge,
} from "@/components/dashboard/status-badge";

export default function BookingsTable({
  bookings,
  summaries,
  onChanged,
}: {
  bookings: Booking[];
  summaries: Record<string, PackageSummary>;
  onChanged: () => void;
}) {
  const [target, setTarget] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);

  const resolvePackageId = (booking: Booking) =>
    typeof booking.packageId === "string" ? booking.packageId : "";

  const handleCancel = async () => {
    if (!target || busy) return;
    setBusy(true);
    try {
      await cancelBooking(target._id);
      toast.add({
        type: "success",
        title: "Booking cancelled",
        description: "Your pending booking has been cancelled.",
      });
      setTarget(null);
      onChanged();
    } catch (err) {
      toast.add({
        type: "error",
        title: "Couldn't cancel booking",
        description: err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="overflow-x-auto rounded-2xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Package</TableHead>
              <TableHead className="hidden sm:table-cell">Event date</TableHead>
              <TableHead className="hidden lg:table-cell">Guests</TableHead>
              <TableHead className="hidden sm:table-cell">Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden lg:table-cell">Payment</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {bookings.map((booking) => {
              const packageId = resolvePackageId(booking);
              const summary = summaries[packageId];
              const name = summary?.name ?? "Catering package";

              return (
                <TableRow key={booking._id}>
                  <TableCell>
                    <Link
                      href={`/dashboard/customer/bookings/${booking._id}`}
                      className="font-medium text-heading hover:text-brand"
                    >
                      {name}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {formatEventType(booking.eventType)}
                      <span className="sm:hidden">
                        {" · "}
                        {formatDate(booking.eventDate)} ·{" "}
                        {formatMoney(booking.totalAmount)}
                      </span>
                    </p>
                  </TableCell>
                  <TableCell className="hidden whitespace-nowrap text-muted-foreground sm:table-cell">
                    {formatDate(booking.eventDate)}
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground lg:table-cell">
                    {booking.guestCount}
                  </TableCell>
                  <TableCell className="hidden font-medium sm:table-cell">
                    {formatMoney(booking.totalAmount)}
                  </TableCell>
                  <TableCell>
                    <BookingStatusBadge status={booking.bookingStatus} />
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <PaymentStatusBadge status={booking.paymentStatus} />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        render={
                          <Link
                            href={`/dashboard/customer/bookings/${booking._id}`}
                          />
                        }
                        aria-label="View booking details"
                      >
                        View
                        <ArrowRight className="ml-1 size-3.5" aria-hidden />
                      </Button>
                      {booking.bookingStatus === "Pending" ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setTarget(booking)}
                        >
                          <XCircle className="mr-1 size-3.5" aria-hidden />
                          Cancel
                        </Button>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <AlertDialog
        open={target !== null}
        onOpenChange={(open) => {
          if (!open && !busy) setTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this booking?</AlertDialogTitle>
            <AlertDialogDescription>
              {target
                ? `Your booking for ${formatDate(
                    target.eventDate
                  )} will be cancelled. This cannot be undone.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => setTarget(null)}
            >
              Keep booking
            </Button>
            <Button variant="destructive" disabled={busy} onClick={handleCancel}>
              {busy ? "Cancelling…" : "Yes, cancel it"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
