"use client";

/**
 * Booking form for a package detail page.
 *
 * Sends POST /api/bookings with ONLY the six form fields - the
 * backend verifies the JWT, loads the package, checks the guest
 * count against the package minimum, validates the date and
 * computes totalAmount itself, so nothing security-sensitive is
 * trusted from here.
 *
 * States handled: session loading (skeleton), logged out (login
 * prompt), client validation (inline errors + toast), submitting
 * (loading button), server errors (banner + toast), success
 * (confirmation panel + toast with the server's total).
 */
import { useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  CheckCircle2,
  Loader2,
  Lock,
  Send,
  Users,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import {
  createBooking,
  BookingApiError,
  type Booking,
} from "@/lib/booking-api";
import { toast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

// "Today" for the date picker - module scope keeps prerender stable
// (same pattern as the footer's YEAR) and the page renders per-request.
const TODAY_KEY = (() => {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
})();

const EVENT_TYPES = [
  { value: "wedding", label: "Wedding" },
  { value: "corporate", label: "Corporate Event" },
  { value: "birthday", label: "Birthday Party" },
  { value: "cultural", label: "Cultural Celebration" },
  { value: "other", label: "Other" },
];

type FieldKey = "eventDate" | "eventLocation" | "guestCount" | "specialInstructions";
type FieldErrors = Partial<Record<FieldKey, string>>;

interface BookingFormProps {
  packageId: string;
  /** Package minimum guest count (server re-checks this). */
  minGuests: number;
  /** 0 means the package doesn't cap the guest count. */
  maxGuests: number;
  pricePerPerson: number;
}

export default function BookingForm({
  packageId,
  minGuests,
  maxGuests,
  pricePerPerson,
}: BookingFormProps) {
  const { data: session, isPending } = authClient.useSession();

  const [eventType, setEventType] = useState(EVENT_TYPES[0].value);
  const [eventDate, setEventDate] = useState("");
  const [eventLocation, setEventLocation] = useState("");
  const [guestCount, setGuestCount] = useState("");
  const [specialInstructions, setSpecialInstructions] = useState("");

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<Booking | null>(null);

  // Display-only estimate - the server always recomputes the real total.
  const guests = Number(guestCount);
  const showEstimate = guestCount.trim() !== "" && Number.isInteger(guests) && guests > 0;
  const estimate = showEstimate ? pricePerPerson * guests : 0;

  const validate = (): FieldErrors => {
    const errors: FieldErrors = {};

    if (!eventDate) {
      errors.eventDate = "Pick an event date";
    } else if (eventDate < TODAY_KEY) {
      errors.eventDate = "The event date cannot be in the past";
    }

    if (eventLocation.trim().length < 3) {
      errors.eventLocation = "Enter the event location (at least 3 characters)";
    }

    if (guestCount.trim() === "" || !Number.isInteger(guests) || guests < 1) {
      errors.guestCount = "Enter the number of guests";
    } else if (guests < minGuests) {
      errors.guestCount = `This package needs at least ${minGuests} guests`;
    } else if (maxGuests > 0 && guests > maxGuests) {
      errors.guestCount = `This package serves up to ${maxGuests} guests`;
    }

    if (specialInstructions.length > 2000) {
      errors.specialInstructions = "Keep instructions under 2000 characters";
    }

    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    setFormError("");
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      toast.add({
        type: "error",
        title: "Check the form",
        description: "Fix the highlighted fields and try again.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const booking = await createBooking({
        packageId,
        eventType,
        eventDate,
        eventLocation: eventLocation.trim(),
        guestCount: guests,
        specialInstructions: specialInstructions.trim(),
      });

      setCreated(booking);
      toast.add({
        type: "success",
        title: "Booking requested!",
        description: `Total $${booking.totalAmount} - ${booking.bookingStatus} until a manager confirms it.`,
      });
    } catch (error) {
      const message =
        error instanceof BookingApiError
          ? error.errors.length > 0
            ? error.errors.join(" ")
            : error.message
          : error instanceof Error
            ? error.message
            : "Something went wrong. Please try again.";

      setFormError(message);
      toast.add({
        type: "error",
        title: "Could not create the booking",
        description: message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setCreated(null);
    setEventType(EVENT_TYPES[0].value);
    setEventDate("");
    setEventLocation("");
    setGuestCount("");
    setSpecialInstructions("");
    setFieldErrors({});
    setFormError("");
  };

  // --- session still loading: keep the layout stable ---
  if (isPending) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading booking form">
        <div className="grid gap-5 sm:grid-cols-2">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-12 w-full rounded-full" />
      </div>
    );
  }

  // --- logged out: ask the visitor to sign in first ---
  if (!session) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand">
          <Lock className="h-5 w-5" aria-hidden />
        </span>
        <h3 className="mt-4 font-display text-lg font-semibold text-heading">
          Log in to book
        </h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-body/80">
          You need an account to request a booking. It only takes a moment,
          and you can track your booking status afterwards.
        </p>
        <div className="mt-5 flex flex-col items-center gap-2 sm:flex-row sm:justify-center">
          <Button
            render={<Link href="/login" />}
            className="rounded-full bg-brand text-white hover:bg-brand-light"
          >
            Log in to book
          </Button>
          <Button
            render={<Link href="/register" />}
            variant="outline"
            className="rounded-full"
          >
            Create an account
          </Button>
        </div>
      </div>
    );
  }

  // --- success: confirmation panel with the server's booking details ---
  if (created) {
    return (
      <div
        className="rounded-2xl border border-border bg-card p-6"
        role="status"
        aria-live="polite"
      >
        <div className="text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand/10 text-brand">
            <CheckCircle2 className="h-7 w-7" aria-hidden />
          </span>
          <h3 className="mt-4 font-display text-xl font-semibold text-heading">
            Booking requested!
          </h3>
          <p className="mt-2 text-sm text-body/80">
            Your event is reserved as <strong>Pending</strong>. The package
            manager will confirm it shortly - you can cancel it any time while
            it&apos;s still pending.
          </p>
        </div>

        <dl className="mt-5 space-y-3 rounded-xl bg-muted/60 p-4 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Booking ID</dt>
            <dd className="font-medium text-heading">{created._id}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Event date</dt>
            <dd className="font-medium text-heading">
              {new Date(created.eventDate).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
                // stored as UTC midnight of the chosen calendar day
                timeZone: "UTC",
              })}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Guests</dt>
            <dd className="font-medium text-heading">{created.guestCount}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Location</dt>
            <dd className="text-right font-medium text-heading">
              {created.eventLocation}
            </dd>
          </div>
          <div className="flex justify-between gap-4 border-t border-border pt-3">
            <dt className="font-medium text-heading">Total (server-calculated)</dt>
            <dd className="font-display text-lg font-semibold text-brand">
              ${created.totalAmount}
            </dd>
          </div>
        </dl>

        <Button
          variant="outline"
          className="mt-5 w-full rounded-full"
          onClick={resetForm}
        >
          Book another event
        </Button>
      </div>
    );
  }

  // --- the form ---
  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {formError && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {formError}
          {formError.toLowerCase().includes("log in") && (
            <> <Link href="/login" className="font-medium underline">Log in</Link></>
          )}
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="booking-event-type">Event type</Label>
          <Select
            value={eventType}
            onValueChange={(value) => setEventType(value ?? EVENT_TYPES[0].value)}
          >
            <SelectTrigger id="booking-event-type" className="w-full">
              <SelectValue>
                {(value) =>
                  EVENT_TYPES.find((t) => t.value === value)?.label ??
                  String(value ?? "")
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {EVENT_TYPES.map((type) => (
                <SelectItem key={type.value} value={type.value}>
                  {type.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="booking-event-date">Event date</Label>
          <Input
            id="booking-event-date"
            type="date"
            min={TODAY_KEY}
            value={eventDate}
            onChange={(e) => {
              setEventDate(e.target.value);
              if (fieldErrors.eventDate) {
                setFieldErrors((prev) => ({ ...prev, eventDate: undefined }));
              }
            }}
            aria-invalid={Boolean(fieldErrors.eventDate)}
            className={fieldErrors.eventDate ? "border-destructive" : ""}
          />
          {fieldErrors.eventDate && (
            <p className="text-sm text-destructive">{fieldErrors.eventDate}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="booking-location">Event location</Label>
          <Input
            id="booking-location"
            type="text"
            placeholder="Venue, address, city"
            value={eventLocation}
            onChange={(e) => {
              setEventLocation(e.target.value);
              if (fieldErrors.eventLocation) {
                setFieldErrors((prev) => ({ ...prev, eventLocation: undefined }));
              }
            }}
            aria-invalid={Boolean(fieldErrors.eventLocation)}
            className={fieldErrors.eventLocation ? "border-destructive" : ""}
          />
          {fieldErrors.eventLocation && (
            <p className="text-sm text-destructive">{fieldErrors.eventLocation}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="booking-guests">Guest count</Label>
          <Input
            id="booking-guests"
            type="number"
            min={minGuests}
            max={maxGuests > 0 ? maxGuests : undefined}
            step={1}
            inputMode="numeric"
            placeholder={`${minGuests}+`}
            value={guestCount}
            onChange={(e) => {
              setGuestCount(e.target.value);
              if (fieldErrors.guestCount) {
                setFieldErrors((prev) => ({ ...prev, guestCount: undefined }));
              }
            }}
            aria-invalid={Boolean(fieldErrors.guestCount)}
            className={fieldErrors.guestCount ? "border-destructive" : ""}
          />
          {fieldErrors.guestCount ? (
            <p className="text-sm text-destructive">{fieldErrors.guestCount}</p>
          ) : (
            <p className="text-xs text-muted-foreground">
              {maxGuests > 0
                ? `Min ${minGuests} - max ${maxGuests} guests`
                : `Min ${minGuests} guests`}{" "}
              · ${pricePerPerson}/person
            </p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="booking-instructions">Special instructions (optional)</Label>
        <Textarea
          id="booking-instructions"
          rows={4}
          maxLength={2000}
          placeholder="Dietary needs, setup timing, theme colors..."
          value={specialInstructions}
          onChange={(e) => {
            setSpecialInstructions(e.target.value);
            if (fieldErrors.specialInstructions) {
              setFieldErrors((prev) => ({ ...prev, specialInstructions: undefined }));
            }
          }}
          aria-invalid={Boolean(fieldErrors.specialInstructions)}
          className={fieldErrors.specialInstructions ? "border-destructive" : ""}
        />
        {fieldErrors.specialInstructions ? (
          <p className="text-sm text-destructive">{fieldErrors.specialInstructions}</p>
        ) : (
          <p className="text-xs text-muted-foreground text-right">
            {specialInstructions.length}/2000
          </p>
        )}
      </div>

      {showEstimate && (
        <div className="flex items-center justify-between rounded-xl bg-muted/60 px-4 py-3 text-sm">
          <span className="inline-flex items-center gap-2 text-body/80">
            <Users className="h-4 w-4 text-brand" aria-hidden />
            Estimated total ({guests} × ${pricePerPerson})
          </span>
          <span className="font-display text-lg font-semibold text-heading">
            ${estimate}
          </span>
        </div>
      )}

      <Button
        type="submit"
        disabled={submitting}
        className="w-full rounded-full bg-brand text-white shadow-lg shadow-brand/25 hover:bg-brand-light disabled:opacity-70"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            Booking your event...
          </>
        ) : (
          <>
            <Send className="h-4 w-4" aria-hidden />
            Request booking
          </>
        )}
      </Button>

      <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
        <CalendarDays className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden />
        The final total is calculated by Caterly from the package price -
        you&apos;ll see it on your booking confirmation.
      </p>
    </form>
  );
}
