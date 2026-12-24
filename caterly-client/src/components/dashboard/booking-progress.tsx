"use client";

/**
 * Booking progress tracker: Requested -> Confirmed -> Completed.
 * Vertical stepper (works at every viewport); a cancelled booking
 * shows a warning banner instead of the stepper.
 */
import { Check, CircleDashed, Clock3, XCircle } from "lucide-react";
import { cn } from "cn";
import {
  formatDate,
  formatDateTime,
  isCompletedEvent,
} from "@/lib/booking-utils";
import type { Booking } from "@/lib/booking-api";

interface Step {
  label: string;
  detail: string;
  state: "done" | "active" | "todo";
}

export default function BookingProgress({ booking }: { booking: Booking }) {
  if (booking.bookingStatus === "Cancelled") {
    return (
      <div
        role="status"
        className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-700"
      >
        <XCircle className="mt-0.5 size-5 shrink-0" aria-hidden />
        <div>
          <p className="font-medium">This booking was cancelled</p>
          <p className="text-sm text-rose-600">
            Last updated {formatDateTime(booking.updatedAt)}. You can book the
            package again from its page if you change your mind.
          </p>
        </div>
      </div>
    );
  }

  const completed = isCompletedEvent(booking);
  const steps: Step[] = [
    {
      label: "Requested",
      detail: formatDateTime(booking.createdAt),
      state: "done",
    },
    {
      label: "Confirmed",
      detail:
        booking.bookingStatus === "Confirmed"
          ? "Confirmed by the manager"
          : "Waiting for manager confirmation",
      state: booking.bookingStatus === "Confirmed" ? "done" : "active",
    },
    {
      label: "Event completed",
      detail: `Scheduled for ${formatDate(booking.eventDate)}`,
      state: completed
        ? "done"
        : booking.bookingStatus === "Confirmed"
          ? "active"
          : "todo",
    },
  ];

  return (
    <ol>
      {steps.map((step, i) => {
        const isLast = i === steps.length - 1;
        return (
          <li key={step.label} className="relative flex gap-3 pb-6 last:pb-0">
            {!isLast ? (
              <span
                className={cn(
                  "absolute top-8 left-4 h-[calc(100%-2rem)] w-px",
                  steps[i + 1].state === "done" ? "bg-brand" : "bg-border"
                )}
                aria-hidden
              />
            ) : null}
            <span
              className={cn(
                "relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border-2 bg-background",
                step.state === "done" && "border-brand bg-brand text-white",
                step.state === "active" && "border-brand text-brand",
                step.state === "todo" && "border-border text-muted-foreground"
              )}
              aria-hidden
            >
              {step.state === "done" ? (
                <Check className="size-4" />
              ) : step.state === "active" ? (
                <Clock3 className="size-4" />
              ) : (
                <CircleDashed className="size-4" />
              )}
            </span>
            <div className="pt-1">
              <p
                className={cn(
                  "text-sm font-medium",
                  step.state === "todo" ? "text-muted-foreground" : "text-heading"
                )}
              >
                {step.label}
              </p>
              <p className="text-xs text-muted-foreground">{step.detail}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
