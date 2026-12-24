/**
 * Pure helpers for the customer dashboard: formatting and statistics.
 * Stats are derived from the customer's own booking list - the backend
 * has no stats endpoint and every number here traces back to real data.
 */
import type { Booking } from "@/lib/booking-api";

export interface DashboardStats {
  /** Every booking the customer made (any status). */
  totalBookings: number;
  /** bookingStatus === "Pending" - requests awaiting manager action. */
  pending: number;
  /** bookingStatus === "Confirmed". */
  confirmed: number;
  /** Confirmed bookings whose event date has already passed. */
  completed: number;
  /** Sum of totalAmount for bookings with paymentStatus === "Paid". */
  totalPaid: number;
}

/** True once a confirmed event's date is in the past. */
export function isCompletedEvent(booking: Booking): boolean {
  return (
    booking.bookingStatus === "Confirmed" &&
    new Date(booking.eventDate).getTime() < Date.now()
  );
}

/** Compute all dashboard statistics from the customer's bookings. */
export function computeDashboardStats(bookings: Booking[]): DashboardStats {
  const stats: DashboardStats = {
    totalBookings: bookings.length,
    pending: 0,
    confirmed: 0,
    completed: 0,
    totalPaid: 0,
  };

  for (const booking of bookings) {
    if (booking.bookingStatus === "Pending") stats.pending += 1;
    if (booking.bookingStatus === "Confirmed") stats.confirmed += 1;
    if (isCompletedEvent(booking)) stats.completed += 1;
    if (booking.paymentStatus === "Paid") stats.totalPaid += booking.totalAmount;
  }

  return stats;
}

/** "$1,250" - whole dollars, no decimals (amounts are integer totals). */
export function formatMoney(amount: number): string {
  return `$${amount.toLocaleString("en-US")}`;
}

/** "Dec 18, 2026" - UTC so event dates never shift by timezone. */
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

/** "Dec 18, 2026, 3:45 PM" - for createdAt/updatedAt timestamps. */
export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** "wedding" -> "Wedding" (booking eventType enum is lowercase). */
export function formatEventType(type: string): string {
  if (!type) return "Event";
  return type.charAt(0).toUpperCase() + type.slice(1);
}
