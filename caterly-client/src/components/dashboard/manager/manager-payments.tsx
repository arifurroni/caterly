"use client";

/**
 * Payments: completed bookings awaiting payment, payment history and
 * revenue totals - all from GET /api/manager/payments.
 *
 * READ-ONLY by design: managers can never mark a booking as Paid (the
 * backend owns paymentStatus; only a payment flow may change it), so
 * this view has no mutation controls at all.
 */
import { useState } from "react";
import { CircleDollarSign, HandCoins, Wallet } from "lucide-react";
import { useManagerPayments } from "@/hooks/use-manager";
import { formatDate, formatMoney } from "@/lib/booking-utils";
import { PaymentStatusBadge } from "@/components/dashboard/status-badge";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { StatCard } from "@/components/dashboard/stat-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ManagerBooking } from "@/lib/manager-api";

export function ManagerPaymentsSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-label="Loading payments">
      <Skeleton className="h-9 w-56" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-64 rounded-2xl" />
      <span className="sr-only">Loading payments</span>
    </div>
  );
}

function PaymentsTable({ rows }: { rows: ManagerBooking[] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Customer</TableHead>
            <TableHead>Package</TableHead>
            <TableHead className="hidden md:table-cell">Event date</TableHead>
            <TableHead className="hidden sm:table-cell">Guests</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead className="hidden lg:table-cell">Payment</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((booking) => (
            <TableRow key={booking._id}>
              <TableCell>
                <p className="font-medium text-heading">{booking.customer.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {booking.customer.email}
                </p>
              </TableCell>
              <TableCell>
                <p className="font-medium text-heading">{booking.package.name}</p>
                <p className="text-xs text-muted-foreground sm:hidden">
                  {formatDate(booking.eventDate)} · {formatMoney(booking.totalAmount)}
                </p>
              </TableCell>
              <TableCell className="hidden whitespace-nowrap text-muted-foreground md:table-cell">
                {formatDate(booking.eventDate)}
              </TableCell>
              <TableCell className="hidden text-muted-foreground sm:table-cell">
                {booking.guestCount}
              </TableCell>
              <TableCell className="font-medium">
                <span className="hidden sm:inline">
                  {formatMoney(booking.totalAmount)}
                </span>
              </TableCell>
              <TableCell className="hidden lg:table-cell">
                <PaymentStatusBadge status={booking.paymentStatus} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export default function ManagerPayments() {
  const { data: payments, loading, error, reload } = useManagerPayments();
  const [tab, setTab] = useState("awaiting");

  if (loading) return <ManagerPaymentsSkeleton />;

  if (error || !payments) {
    return (
      <ErrorState
        title="Couldn't load payments"
        message={error ?? "Something went wrong while loading payments."}
        onRetry={reload}
      />
    );
  }

  const { awaitingPayment, history, totals } = payments;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-heading sm:text-3xl">
            Payments
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Completed events awaiting payment and your payment history
          </p>
        </div>
        <p className="rounded-full border border-border bg-muted/50 px-3 py-1 text-xs text-muted-foreground">
          Payments are marked Paid by the backend - this view is read-only
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Collected"
          value={formatMoney(totals.collected)}
          hint="Recorded as Paid"
          icon={Wallet}
        />
        <StatCard
          label="Outstanding"
          value={formatMoney(totals.outstanding)}
          hint="Confirmed, payment pending"
          icon={HandCoins}
        />
        <StatCard
          label="Awaiting payment"
          value={totals.awaitingCount}
          hint="Completed events not yet paid"
          icon={CircleDollarSign}
        />
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="awaiting">
            Awaiting payment ({awaitingPayment.length})
          </TabsTrigger>
          <TabsTrigger value="history">
            Payment history ({history.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="awaiting" className="space-y-4">
          {awaitingPayment.length === 0 ? (
            <EmptyState
              title="Nothing awaiting payment"
              message="Completed events whose payment is still pending will show up here."
            />
          ) : (
            <>
              <p className="text-sm text-muted-foreground">
                Completed, awaiting collection:{" "}
                <span className="font-medium text-heading">
                  {formatMoney(totals.awaitingTotal)}
                </span>
              </p>
              <PaymentsTable rows={awaitingPayment} />
            </>
          )}
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          {history.length === 0 ? (
            <EmptyState
              title="No payment history yet"
              message="Payments recorded by the backend will appear here."
            />
          ) : (
            <>
              <p className="text-sm text-muted-foreground">
                Total collected:{" "}
                <span className="font-medium text-heading">
                  {formatMoney(totals.collected)}
                </span>
              </p>
              <PaymentsTable rows={history} />
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
