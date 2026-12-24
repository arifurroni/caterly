"use client";

/**
 * Booking details page: progress tracker, full booking info, payment
 * summary and (for pending bookings) the cancel action.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CreditCard, XCircle } from "lucide-react";
import { toast } from "@/components/ui/toast";
import { cancelBooking } from "@/lib/booking-api";
import {
  createCheckoutSession,
  fetchBookingPayments,
  verifyPayment,
  type PaymentAttempt,
  type PaymentAttemptStatus,
} from "@/lib/payment-api";
import { useMyBooking, usePackageSummaries } from "@/hooks/use-bookings";
import {
  formatDate,
  formatDateTime,
  formatEventType,
  formatMoney,
  isCompletedEvent,
} from "@/lib/booking-utils";
import BookingProgress from "@/components/dashboard/booking-progress";
import {
  BookingStatusBadge,
  PaymentStatusBadge,
} from "@/components/dashboard/status-badge";
import { ErrorState } from "@/components/shared/states";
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
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function DetailSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading booking">
      <Skeleton className="h-5 w-40" />
      <Skeleton className="h-9 w-72" />
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-64 rounded-2xl lg:col-span-2" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
      <span className="sr-only">Loading booking details</span>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-border py-3 last:border-0 sm:flex-row sm:items-baseline sm:gap-4">
      <dt className="w-40 shrink-0 text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium text-heading">{value}</dd>
    </div>
  );
}

// Attempt-level colors (a booking itself is only Pending/Paid; single
// attempts can also be Failed or Cancelled - see payment.model.js).
const ATTEMPT_BADGE: Record<PaymentAttemptStatus, string> = {
  Paid: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Pending: "border-amber-200 bg-amber-50 text-amber-700",
  Failed: "border-rose-200 bg-rose-50 text-rose-600",
  Cancelled: "border-border bg-muted text-muted-foreground",
};

function AttemptBadge({ status }: { status: PaymentAttemptStatus }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium ${ATTEMPT_BADGE[status]}`}
      data-status={status}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {status}
    </span>
  );
}

export default function BookingDetailView({ id }: { id: string }) {
  const { booking, loading, error, reload } = useMyBooking(id);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [payBusy, setPayBusy] = useState(false);
  const [attempts, setAttempts] = useState<PaymentAttempt[]>([]);
  const [attemptsKey, setAttemptsKey] = useState(0);
  const handledReturn = useRef(false);

  const packageIds = useMemo(
    () => [typeof booking?.packageId === "string" ? booking.packageId : ""],
    [booking]
  );
  const summaries = usePackageSummaries(packageIds);

  // Payment attempts (unique transaction ids + outcomes) for this
  // booking - refreshed after a verification round-trip.
  useEffect(() => {
    if (!booking?._id) return;
    let cancelled = false;
    fetchBookingPayments(booking._id)
      .then((rows) => {
        if (!cancelled) setAttempts(rows);
      })
      .catch(() => {
        // The attempts list is informational - the card stays usable.
      });
    return () => {
      cancelled = true;
    };
  }, [booking?._id, attemptsKey]);

  // Returning from Stripe: the success/cancel URLs carry the Checkout
  // Session id. The BACKEND verifies it against Stripe's API - this
  // page never assumes the payment succeeded just because the URL says
  // so. Runs at most once per mount; verification is idempotent.
  useEffect(() => {
    if (!booking?._id || handledReturn.current) return;
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get("session_id");
    if (!sessionId) return;
    handledReturn.current = true;
    const wasCancelled = params.get("payment") === "cancelled";

    verifyPayment(booking._id, sessionId, wasCancelled)
      .then((result) => {
        if (result.paymentStatus === "Paid") {
          toast.add({
            type: "success",
            title: "Payment confirmed",
            description: `Transaction ${result.transactionId} verified - this booking is fully paid.`,
          });
        } else if (result.paymentStatus === "Cancelled") {
          toast.add({
            type: "info",
            title: "Payment cancelled",
            description: "No charge was made. You can start the payment again anytime.",
          });
        } else {
          toast.add({
            type: "info",
            title: "Payment not completed",
            description: "The checkout session is still open - you can continue below.",
          });
        }
      })
      .catch((err) => {
        toast.add({
          type: "error",
          title: "Couldn't verify the payment",
          description: err instanceof Error ? err.message : "Please try again.",
        });
      })
      .finally(() => {
        // Strip the query params so a refresh never re-runs verification.
        window.history.replaceState({}, "", window.location.pathname);
        setAttemptsKey((k) => k + 1);
        reload();
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload identity changes each render; the ref guard makes this run once
  }, [booking?._id]);

  const handlePay = async () => {
    if (!booking || payBusy) return;
    setPayBusy(true);
    try {
      const session = await createCheckoutSession(booking._id);
      // Full-page redirect to Stripe's hosted Checkout page - the card
      // form never touches this app and no Stripe key runs in the browser.
      window.location.assign(session.url);
    } catch (err) {
      toast.add({
        type: "error",
        title: "Couldn't start the payment",
        description: err instanceof Error ? err.message : "Please try again.",
      });
      setPayBusy(false);
    }
  };

  const handleCancel = async () => {
    if (!booking || busy) return;
    setBusy(true);
    try {
      await cancelBooking(booking._id);
      toast.add({
        type: "success",
        title: "Booking cancelled",
        description: "Your pending booking has been cancelled.",
      });
      setCancelOpen(false);
      reload();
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

  if (loading) return <DetailSkeleton />;

  if (error) {
    return (
      <div className="space-y-4">
        <Button
          variant="ghost"
          size="sm"
          render={<Link href="/dashboard/customer/bookings" />}
          className="-ml-2 text-muted-foreground"
        >
          <ArrowLeft className="mr-1 size-4" aria-hidden />
          Back to my bookings
        </Button>
        <ErrorState
          title={
            error.toLowerCase().includes("not found")
              ? "Booking not found"
              : "Couldn't load this booking"
          }
          message={error}
          onRetry={reload}
        />
      </div>
    );
  }

  if (!booking) return null;

  const packageId =
    typeof booking.packageId === "string" ? booking.packageId : "";
  const summary = summaries[packageId];
  const perPerson =
    summary && booking.guestCount > 0
      ? Math.round(booking.totalAmount / booking.guestCount)
      : null;
  // Pay-after-service: the full amount becomes payable only once the
  // manager has walked the event through to "Completed".
  const canPay =
    booking.bookingStatus === "Confirmed" &&
    booking.eventStatus === "Completed" &&
    booking.paymentStatus !== "Paid";
  const progressNote =
    booking.bookingStatus === "Pending"
      ? "We will notify you when the manager confirms your event."
      : booking.bookingStatus === "Cancelled"
        ? "This booking has been cancelled."
        : isCompletedEvent(booking)
          ? "This event has already taken place. Thank you!"
          : "Your event is confirmed and scheduled.";

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Button
          variant="ghost"
          size="sm"
          render={<Link href="/dashboard/customer/bookings" />}
          className="-ml-2 text-muted-foreground"
        >
          <ArrowLeft className="mr-1 size-4" aria-hidden />
          Back to my bookings
        </Button>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-semibold text-heading sm:text-3xl">
                {summary?.name ?? "Catering package"}
              </h1>
              <BookingStatusBadge status={booking.bookingStatus} />
              <PaymentStatusBadge status={booking.paymentStatus} />
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Booked on {formatDateTime(booking.createdAt)} · ID{" "}
              <span className="font-mono text-xs">{booking._id}</span>
            </p>
          </div>
          {summary ? (
            <Button
              variant="outline"
              render={<Link href={`/packages/${summary.slug}`} />}
              className="rounded-full border-brand/30 text-brand hover:bg-muted hover:text-brand"
            >
              View package
            </Button>
          ) : null}
        </div>
      </div>

      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle>Booking progress</CardTitle>
          <CardDescription>{progressNote}</CardDescription>
        </CardHeader>
        <CardContent>
          <BookingProgress booking={booking} />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="rounded-2xl lg:col-span-2">
          <CardHeader>
            <CardTitle>Booking details</CardTitle>
          </CardHeader>
          <CardContent>
            <dl>
              <DetailRow
                label="Event type"
                value={formatEventType(booking.eventType)}
              />
              <DetailRow
                label="Event date"
                value={formatDate(booking.eventDate)}
              />
              <DetailRow
                label="Location"
                value={booking.eventLocation}
              />
              <DetailRow
                label="Guests"
                value={`${booking.guestCount} guests`}
              />
              <DetailRow
                label="Special instructions"
                value={
                  booking.specialInstructions?.trim() ? (
                    <span className="font-normal text-foreground">
                      {booking.specialInstructions}
                    </span>
                  ) : (
                    <span className="font-normal text-muted-foreground">
                      None provided
                    </span>
                  )
                }
              />
              <DetailRow
                label="Last updated"
                value={formatDateTime(booking.updatedAt)}
              />
            </dl>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle>Payment summary</CardTitle>
              <CardDescription>
                {booking.paymentStatus === "Paid"
                  ? "This booking is fully paid."
                  : canPay
                    ? "Your event is complete - settle the full amount below."
                    : "Payment opens once the manager marks the event as completed."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  Total amount
                </span>
                <span className="text-xl font-semibold text-heading">
                  {formatMoney(booking.totalAmount)}
                </span>
              </div>
              {perPerson !== null ? (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    {booking.guestCount} × {formatMoney(perPerson)}/person
                  </span>
                  <PaymentStatusBadge status={booking.paymentStatus} />
                </div>
              ) : null}
              <div className="rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground">
                Amounts are calculated server-side from the package price and
                guest count - they cannot be edited after booking.
              </div>
              {canPay ? (
                <Button
                  className="w-full justify-center"
                  onClick={handlePay}
                  disabled={payBusy}
                >
                  <CreditCard className="mr-2 size-4" aria-hidden />
                  {payBusy
                    ? "Redirecting to Stripe…"
                    : `Pay ${formatMoney(booking.totalAmount)}`}
                </Button>
              ) : null}
              {attempts.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">
                    Payment attempts
                  </p>
                  <ul className="space-y-2">
                    {attempts.slice(0, 5).map((attempt) => (
                      <li
                        key={attempt._id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-border px-3 py-2"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-mono text-xs text-foreground">
                            {attempt.transactionId}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {formatDateTime(attempt.paidAt ?? attempt.createdAt)}
                          </p>
                        </div>
                        <AttemptBadge status={attempt.status} />
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {booking.bookingStatus === "Pending" ? (
                <Button
                  variant="outline"
                  className="w-full justify-center text-destructive hover:bg-destructive/5 hover:text-destructive"
                  onClick={() => setCancelOpen(true)}
                >
                  <XCircle className="mr-2 size-4" aria-hidden />
                  Cancel booking
                </Button>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>

      <AlertDialog
        open={cancelOpen}
        onOpenChange={(open) => {
          if (!open && !busy) setCancelOpen(false);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this booking?</AlertDialogTitle>
            <AlertDialogDescription>
              Your booking for {formatDate(booking.eventDate)} will be
              cancelled. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => setCancelOpen(false)}
            >
              Keep booking
            </Button>
            <Button
              variant="destructive"
              disabled={busy}
              onClick={handleCancel}
            >
              {busy ? "Cancelling…" : "Yes, cancel it"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
