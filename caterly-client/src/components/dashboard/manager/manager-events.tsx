"use client";

/**
 * Confirmed events and their workflow:
 *   Confirmed -> Preparation -> In Progress -> Completed
 *
 * The BACKEND owns the transition rules (one step forward at a time,
 * own packages only) - this view only ever offers the next legal step
 * and surfaces the server's 409/403 as a toast if the state changed
 * underneath. There is no control to jump or go backwards.
 */
import { useMemo, useState } from "react";
import { ArrowRight, CalendarClock, Check, Clock3, MapPin, Users } from "lucide-react";
import { useManagerBookings } from "@/hooks/use-manager";
import {
  EVENT_PHASES,
  nextEventPhase,
  setEventStatus,
  type EventStatus,
  type ManagerBooking,
} from "@/lib/manager-api";
import { formatDate, formatEventType, formatMoney } from "@/lib/booking-utils";
import {
  EventStatusBadge,
  PaymentStatusBadge,
} from "@/components/dashboard/status-badge";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { toast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type PhaseFilter = "All" | EventStatus;
const PHASE_FILTERS: PhaseFilter[] = ["All", ...EVENT_PHASES];

const NEXT_ACTION_LABEL: Record<EventStatus, string> = {
  Confirmed: "Start preparation",
  Preparation: "Mark in progress",
  "In Progress": "Mark completed",
  Completed: "Event completed",
};

export function ManagerEventsSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-label="Loading events">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-8 w-80" />
      <div className="grid gap-4 lg:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-56 rounded-2xl" />
        ))}
      </div>
      <span className="sr-only">Loading events</span>
    </div>
  );
}

/** Horizontal 4-phase tracker for one event. */
function EventStepper({ current }: { current: EventStatus }) {
  const currentIndex = EVENT_PHASES.indexOf(current);

  return (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-3">
      {EVENT_PHASES.map((phase, i) => {
        const state = i < currentIndex ? "done" : i === currentIndex ? "active" : "todo";
        return (
          <li key={phase} className="flex items-center gap-2">
            <span
              className={`flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-[10px] font-semibold ${
                state === "done"
                  ? "border-brand bg-brand text-white"
                  : state === "active"
                    ? "border-brand text-brand"
                    : "border-border text-muted-foreground"
              }`}
              aria-hidden
            >
              {state === "done" ? (
                <Check className="size-3" />
              ) : state === "active" ? (
                <Clock3 className="size-3" />
              ) : (
                i + 1
              )}
            </span>
            <span
              className={`text-xs ${
                state === "todo"
                  ? "text-muted-foreground"
                  : "font-medium text-heading"
              }`}
            >
              {phase}
            </span>
            {i < EVENT_PHASES.length - 1 ? (
              <ArrowRight
                className={`size-3.5 ${
                  i < currentIndex ? "text-brand" : "text-border"
                }`}
                aria-hidden
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

export default function ManagerEvents() {
  const { data: bookings, loading, error, reload } = useManagerBookings();
  const [filter, setFilter] = useState<PhaseFilter>("All");
  const [target, setTarget] = useState<ManagerBooking | null>(null);
  const [busy, setBusy] = useState(false);

  // Only confirmed bookings take part in the event workflow
  const events = useMemo(
    () => (bookings ?? []).filter((b) => b.bookingStatus === "Confirmed"),
    [bookings]
  );
  const filtered = useMemo(
    () =>
      filter === "All"
        ? events
        : events.filter((b) => (b.eventStatus ?? "Confirmed") === filter),
    [events, filter]
  );

  const handleAdvance = async () => {
    if (!target) return;
    const next = nextEventPhase(target.eventStatus ?? "Confirmed");
    if (!next || busy) return;

    setBusy(true);
    try {
      await setEventStatus(target._id, next);
      toast.add({
        type: "success",
        title: `Event moved to ${next}`,
        description: `${target.package.name} for ${target.customer.name} is now in ${next.toLowerCase()}.`,
      });
      setTarget(null);
      reload();
    } catch (err) {
      toast.add({
        type: "error",
        title: "Couldn't update the event",
        description: err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <ManagerEventsSkeleton />;

  if (error) {
    return (
      <ErrorState
        title="Couldn't load events"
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
            Events
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {events.length} confirmed event{events.length === 1 ? "" : "s"} in
            your pipeline
          </p>
        </div>
        <p className="rounded-full border border-border bg-muted/50 px-3 py-1 text-xs text-muted-foreground">
          Confirmed → Preparation → In Progress → Completed
        </p>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by event phase">
        {PHASE_FILTERS.map((f) => (
          <Button
            key={f}
            size="sm"
            variant={filter === f ? "default" : "outline"}
            className="rounded-full"
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
          >
            {f}
            <span className="ml-1.5 text-xs opacity-70">
              {f === "All"
                ? events.length
                : events.filter((b) => (b.eventStatus ?? "Confirmed") === f).length}
            </span>
          </Button>
        ))}
      </div>

      {events.length === 0 ? (
        <EmptyState
          title="No confirmed events"
          message="Accept a booking request first - confirmed events then move through the workflow here."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={`No events in ${filter}`}
          message="Try a different phase filter."
        />
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {filtered.map((booking) => {
            const current = booking.eventStatus ?? "Confirmed";
            const next = nextEventPhase(current);

            return (
              <Card key={booking._id} className="rounded-2xl">
                <CardHeader className="flex-row items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-heading">
                      {booking.package.name}
                    </p>
                    <p className="truncate text-sm text-muted-foreground">
                      {booking.customer.name} · {formatEventType(booking.eventType)}
                    </p>
                  </div>
                  <EventStatusBadge status={current} className="shrink-0" />
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarClock className="size-4 text-brand" aria-hidden />
                      {formatDate(booking.eventDate)}
                    </span>
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <MapPin className="size-4 shrink-0 text-brand" aria-hidden />
                      {booking.eventLocation}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="size-4 text-brand" aria-hidden />
                      {booking.guestCount} guests
                    </span>
                    <span className="font-medium text-heading">
                      {formatMoney(booking.totalAmount)}
                    </span>
                  </div>

                  <EventStepper current={current} />

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                    <div className="flex items-center gap-2">
                      {current === "Completed" ? (
                        <>
                          <PaymentStatusBadge status={booking.paymentStatus} />
                          <span className="text-xs text-muted-foreground">
                            {booking.paymentStatus === "Paid"
                              ? "Payment received"
                              : "Awaiting payment"}
                          </span>
                        </>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          Next: {next ? NEXT_ACTION_LABEL[next] : "—"}
                        </span>
                      )}
                    </div>
                    {next ? (
                      <Button
                        size="sm"
                        onClick={() => setTarget(booking)}
                        aria-label={`${NEXT_ACTION_LABEL[next]} for ${booking.package.name}`}
                      >
                        {NEXT_ACTION_LABEL[next]}
                        <ArrowRight className="ml-1 size-3.5" aria-hidden />
                      </Button>
                    ) : (
                      <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-700">
                        <Check className="size-3" aria-hidden />
                        Done
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Advance confirmation */}
      <AlertDialog
        open={target !== null}
        onOpenChange={(open) => {
          if (!open && !busy) setTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {target && nextEventPhase(target.eventStatus ?? "Confirmed")
                ? `${
                    NEXT_ACTION_LABEL[
                      nextEventPhase(target.eventStatus ?? "Confirmed") as EventStatus
                    ]
                  }?`
                : "Update event?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {target
                ? `${target.package.name} for ${target.customer.name} will move from ${
                    target.eventStatus ?? "Confirmed"
                  } to ${
                    nextEventPhase(target.eventStatus ?? "Confirmed") ?? ""
                  }. The backend records the change.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="outline" disabled={busy} onClick={() => setTarget(null)}>
              Cancel
            </Button>
            <Button disabled={busy} onClick={handleAdvance}>
              {busy ? "Updating…" : "Confirm"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
