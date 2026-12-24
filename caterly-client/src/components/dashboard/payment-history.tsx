"use client";

/**
 * Payment history derived from the customer's bookings: one row per
 * booking with its payment status and amount, plus a paid total.
 * (The backend has no separate payments collection yet - paymentStatus
 * on the booking is the source of truth.)
 */
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Booking } from "@/lib/booking-api";
import { formatDateTime, formatMoney } from "@/lib/booking-utils";
import type { PackageSummary } from "@/hooks/use-bookings";
import {
  BookingStatusBadge,
  PaymentStatusBadge,
} from "@/components/dashboard/status-badge";

export default function PaymentHistory({
  bookings,
  summaries,
}: {
  bookings: Booking[];
  summaries: Record<string, PackageSummary>;
}) {
  const totalPaid = bookings
    .filter((b) => b.paymentStatus === "Paid")
    .reduce((sum, b) => sum + b.totalAmount, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3">
        <div>
          <p className="text-sm text-muted-foreground">Total paid</p>
          <p className="text-xl font-semibold text-heading">
            {formatMoney(totalPaid)}
          </p>
        </div>
        <p className="text-sm text-muted-foreground">
          {bookings.filter((b) => b.paymentStatus === "Paid").length} of{" "}
          {bookings.length} bookings settled
        </p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Package</TableHead>
              <TableHead className="hidden sm:table-cell">Requested</TableHead>
              <TableHead className="hidden sm:table-cell">Amount</TableHead>
              <TableHead>Payment</TableHead>
              <TableHead className="hidden lg:table-cell">Booking</TableHead>
              <TableHead className="text-right">Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {bookings.map((booking) => {
              const packageId =
                typeof booking.packageId === "string" ? booking.packageId : "";
              const name = summaries[packageId]?.name ?? "Catering package";

              return (
                <TableRow key={booking._id}>
                  <TableCell>
                    <span className="font-medium text-heading">{name}</span>
                    <p className="text-xs text-muted-foreground sm:hidden">
                      {formatDateTime(booking.createdAt)} ·{" "}
                      {formatMoney(booking.totalAmount)}
                    </p>
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground sm:table-cell">
                    {formatDateTime(booking.createdAt)}
                  </TableCell>
                  <TableCell className="hidden font-medium sm:table-cell">
                    {formatMoney(booking.totalAmount)}
                  </TableCell>
                  <TableCell>
                    <PaymentStatusBadge status={booking.paymentStatus} />
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <BookingStatusBadge status={booking.bookingStatus} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Link
                      href={`/dashboard/customer/bookings/${booking._id}`}
                      className="inline-flex items-center gap-1 text-sm text-brand hover:underline"
                      aria-label="View booking details"
                    >
                      View
                      <ArrowRight className="size-3.5" aria-hidden />
                    </Link>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
