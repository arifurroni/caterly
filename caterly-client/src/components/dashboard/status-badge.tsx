/**
 * Status badges for the dashboard - colored dots + labels built on the
 * shared Badge so every table/detail view stays consistent.
 */
import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import type { BookingStatus, PaymentStatus } from "@/lib/booking-api";
import type { EventStatus } from "@/lib/manager-api";

const BOOKING_BADGE: Record<BookingStatus, string> = {
  Pending: "border-amber-200 bg-amber-50 text-amber-700",
  Confirmed: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Cancelled: "border-rose-200 bg-rose-50 text-rose-600",
};

const PAYMENT_BADGE: Record<PaymentStatus, string> = {
  Pending: "border-amber-200 bg-amber-50 text-amber-700",
  Paid: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Failed: "border-rose-200 bg-rose-50 text-rose-600",
};

// Event workflow phases (manager dashboard) - one color per phase so
// the events page is scannable at a glance.
const EVENT_BADGE: Record<EventStatus, string> = {
  Confirmed: "border-sky-200 bg-sky-50 text-sky-700",
  Preparation: "border-amber-200 bg-amber-50 text-amber-700",
  "In Progress": "border-violet-200 bg-violet-50 text-violet-700",
  Completed: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

function StatusDot() {
  return (
    <span className="size-1.5 shrink-0 rounded-full bg-current" aria-hidden />
  );
}

/** Booking status: Pending / Confirmed / Cancelled. */
export function BookingStatusBadge({
  status,
  className,
}: {
  status: BookingStatus;
  className?: string;
}) {
  return (
    <Badge
      variant="outline"
      className={cn(BOOKING_BADGE[status], className)}
      data-status={status}
    >
      <StatusDot />
      {status}
    </Badge>
  );
}

/** Payment status: Pending / Paid / Failed. */
export function PaymentStatusBadge({
  status,
  className,
}: {
  status: PaymentStatus;
  className?: string;
}) {
  return (
    <Badge
      variant="outline"
      className={cn(PAYMENT_BADGE[status], className)}
      data-status={status}
    >
      <StatusDot />
      {status}
    </Badge>
  );
}

/** Event workflow phase: Confirmed / Preparation / In Progress / Completed. */
export function EventStatusBadge({
  status,
  className,
}: {
  status: EventStatus;
  className?: string;
}) {
  return (
    <Badge
      variant="outline"
      className={cn(EVENT_BADGE[status], className)}
      data-status={status}
    >
      <StatusDot />
      {status}
    </Badge>
  );
}
