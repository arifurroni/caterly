/**
 * Payments API client - the pay-after-service Stripe Checkout flow
 * (/api/payments).
 *
 * The backend owns everything about money: it picks the amount from
 * the booking in the database, creates the Stripe Checkout Session,
 * and verifies the payment with Stripe's API before ever reporting
 * "Paid". These functions only relay that server-side result - a
 * frontend response is never treated as proof of payment.
 *
 * Errors reuse BookingApiError so existing toast handling works.
 */
import { getAuthToken, API_BASE } from "@/lib/api";
import { BookingApiError } from "@/lib/booking-api";

/** Attempt-level status (a booking itself is only Pending/Paid). */
export type PaymentAttemptStatus = "Pending" | "Paid" | "Failed" | "Cancelled";

/** One payment attempt as stored in MongoDB (see payment.model.js). */
export interface PaymentAttempt {
  _id: string;
  bookingId: string;
  /** Server-generated unique transaction id, e.g. TXN-M...-A1B2C3. */
  transactionId: string;
  status: PaymentAttemptStatus;
  amount: number;
  currency: string;
  failureReason: string;
  paidAt: string | null;
  createdAt: string;
}

/** Result of starting checkout: the Stripe-hosted URL to redirect to. */
export interface CheckoutSession {
  url: string;
  sessionId: string;
  transactionId: string;
}

/** Result of server-side verification. */
export interface VerifyResult {
  paymentStatus: PaymentAttemptStatus;
  transactionId: string;
  amount: number;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: string[];
}

/** Same JWT + envelope flow as lib/booking-api.ts. */
async function paymentFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await getAuthToken();
  if (!token) {
    throw new BookingApiError("Please log in to pay for this booking", 401);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });

  const body: ApiResponse<T> | null = await res.json().catch(() => null);

  if (!res.ok || !body?.success) {
    throw new BookingApiError(
      body?.message || `Request failed (${res.status})`,
      res.status,
      body?.errors ?? []
    );
  }

  return body.data;
}

/**
 * Start a Stripe Checkout Session for the FULL booking amount.
 * The server refuses (409) unless the booking is confirmed, its event
 * is completed and it is not already paid. On success, redirect the
 * browser to the returned `url` (Stripe-hosted page).
 */
export async function createCheckoutSession(bookingId: string): Promise<CheckoutSession> {
  return paymentFetch<CheckoutSession>("/api/payments/checkout", {
    method: "POST",
    body: JSON.stringify({ bookingId }),
  });
}

/**
 * Ask the backend to verify the payment after returning from Stripe.
 * `sessionId` comes from the success/cancel URL; `cancelled` marks a
 * deliberate back-out. The verdict ("Paid" etc.) is decided by the
 * server against Stripe's API, not by anything sent here.
 */
export async function verifyPayment(
  bookingId: string,
  sessionId: string,
  cancelled = false
): Promise<VerifyResult> {
  return paymentFetch<VerifyResult>("/api/payments/verify", {
    method: "POST",
    body: JSON.stringify({ bookingId, sessionId, cancelled }),
  });
}

/** Payment attempts of a booking (owner / manager / admin can read). */
export async function fetchBookingPayments(bookingId: string): Promise<PaymentAttempt[]> {
  return paymentFetch<PaymentAttempt[]>(
    `/api/payments/booking/${encodeURIComponent(bookingId)}`
  );
}
