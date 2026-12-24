/**
 * Manager dashboard API client - talks to the Express backend
 * (/api/manager/*, /api/bookings/*, /api/packages/*, /api/auth/profile).
 *
 * Same flow as lib/booking-api.ts: ask BetterAuth for a JWT and send it
 * as `Authorization: Bearer <token>`. Everything here is scoped by the
 * BACKEND to the caller's own packages/bookings - this file never picks
 * a manager id itself except where the route requires one
 * (GET /api/packages/manager/:managerId uses the session user's id).
 *
 * Managers never send prices for bookings and never mark payments as
 * Paid: there is simply no function for either in this file.
 */
import { getAuthToken, API_BASE } from "@/lib/api";
import type { Booking, BookingStatus } from "@/lib/booking-api";
import type { CateringPackage, MenuItem, PackageCategory } from "@/lib/packages-api";

/** Event workflow phases, in the only order the backend allows. */
export type EventStatus = "Confirmed" | "Preparation" | "In Progress" | "Completed";
export const EVENT_PHASES: EventStatus[] = [
  "Confirmed",
  "Preparation",
  "In Progress",
  "Completed",
];

/** Next phase in the workflow (what the manager may request). */
export function nextEventPhase(current: EventStatus): EventStatus | null {
  const index = EVENT_PHASES.indexOf(current);
  return index >= 0 && index < EVENT_PHASES.length - 1
    ? EVENT_PHASES[index + 1]
    : null;
}

/** A booking as the manager endpoints return it: + customer/package info. */
export interface ManagerBooking extends Booking {
  /** null while Pending/Cancelled; "Confirmed" right after accepting. */
  eventStatus: EventStatus | null;
  customer: { id: string; name: string; email: string };
  package: { id: string; name: string; slug: string };
}

export interface ManagerOverviewStats {
  totalPackages: number;
  publishedPackages: number;
  totalBookings: number;
  pendingRequests: number;
  confirmedEvents: number;
  cancelledBookings: number;
  events: Record<"Confirmed" | "Preparation" | "InProgress" | "Completed", number>;
  awaitingPaymentCount: number;
}

/* --- aggregation-based analytics (shared with admin-api.ts) --- */

/** One row of the booking status distribution. */
export interface StatusCount {
  status: string;
  count: number;
}

/** One month of the rolling revenue window (zero-filled by the server). */
export interface MonthlyRevenueRow {
  /** "YYYY-MM" (UTC) */
  month: string;
  /** Short label for chart ticks, e.g. "Jul" */
  label: string;
  /** Payments collected that month (sum of Paid payment records) */
  revenue: number;
  revenueCount: number;
  /** Non-cancelled bookings created that month (booked value) */
  booked: number;
  bookings: number;
}

/** A package ranked by booking count (joined with package details). */
export interface PopularPackage {
  packageId: string;
  name: string;
  slug: string;
  category: string;
  bookings: number;
  guests: number;
  revenue: number;
}

/** Total bookings per manager (admin overview; "Unassigned" may be null id). */
export interface ManagerBookingsStat {
  managerId: string | null;
  name: string;
  email: string;
  businessName: string;
  totalBookings: number;
  pendingBookings: number;
  revenue: number;
}

export interface ManagerOverview {
  stats: ManagerOverviewStats;
  revenue: { booked: number; collected: number; outstanding: number };
  recentRequests: ManagerBooking[];
  /** [{ status, count }] - all three statuses always present */
  statusDistribution: StatusCount[];
  /** Last 12 months, oldest first, zero-filled */
  monthlyRevenue: MonthlyRevenueRow[];
  /** Top packages by booking count (empty array when no bookings) */
  popularPackages: PopularPackage[];
}

export interface ManagerPayments {
  awaitingPayment: ManagerBooking[];
  history: ManagerBooking[];
  totals: {
    collected: number;
    outstanding: number;
    awaitingCount: number;
    awaitingTotal: number;
    historyCount: number;
  };
}

/** Whitelisted business fields (the only ones the backend accepts). */
export interface BusinessProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string | null;
  businessName: string;
  businessPhone: string;
  businessAddress: string;
  businessDescription: string;
}

/** Create body for POST /api/packages (menuItems >= 1, server validates). */
export interface PackageInput {
  name: string;
  description: string;
  category: PackageCategory;
  image: string;
  pricePerPerson: number;
  minimumGuests: number;
  menuItems: MenuItem[];
  additionalInformation?: string;
  isPublished: boolean;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: string[];
}

/** Error with the HTTP status + server validation messages attached. */
export class ManagerApiError extends Error {
  readonly status: number;
  readonly errors: string[];

  constructor(message: string, status: number, errors: string[] = []) {
    super(message);
    this.name = "ManagerApiError";
    this.status = status;
    this.errors = errors;
  }
}

/**
 * Shared helper for every manager dashboard call - same JWT flow as
 * bookingFetch. 401 (no/expired session) and 403 (wrong role) arrive
 * as ManagerApiError with the status attached.
 */
async function managerFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getAuthToken();
  if (!token) {
    throw new ManagerApiError("Please log in to open the manager dashboard", 401);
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
    throw new ManagerApiError(
      body?.message || `Request failed (${res.status})`,
      res.status,
      body?.errors ?? []
    );
  }

  return body.data;
}

// --- dashboard reads ---

/** GET /api/manager/overview - statistics + revenue (own packages only). */
export async function fetchManagerOverview(): Promise<ManagerOverview> {
  return managerFetch<ManagerOverview>("/api/manager/overview");
}

/** GET /api/manager/bookings - booking requests for own packages. */
export async function fetchManagerBookings(): Promise<ManagerBooking[]> {
  return managerFetch<ManagerBooking[]>("/api/manager/bookings");
}

/** GET /api/manager/payments - awaiting payment + history (read-only). */
export async function fetchManagerPayments(): Promise<ManagerPayments> {
  return managerFetch<ManagerPayments>("/api/manager/payments");
}

// --- booking request actions (backend authorizes every transition) ---

/** PATCH /api/bookings/:id/confirm - accept a Pending request. */
export async function acceptBookingRequest(id: string): Promise<ManagerBooking> {
  return managerFetch<ManagerBooking>(
    `/api/bookings/${encodeURIComponent(id)}/confirm`,
    { method: "PATCH" }
  );
}

/** PATCH /api/bookings/:id/reject - reject a Pending request. */
export async function rejectBookingRequest(id: string): Promise<ManagerBooking> {
  return managerFetch<ManagerBooking>(
    `/api/bookings/${encodeURIComponent(id)}/reject`,
    { method: "PATCH" }
  );
}

/**
 * PATCH /api/bookings/:id/event-status - advance the event workflow.
 * The backend decides whether this transition is legal (one step at a
 * time, own packages only); a 409 comes back as ManagerApiError.
 */
export async function setEventStatus(
  id: string,
  status: EventStatus
): Promise<ManagerBooking> {
  return managerFetch<ManagerBooking>(
    `/api/bookings/${encodeURIComponent(id)}/event-status`,
    { method: "PATCH", body: JSON.stringify({ status }) }
  );
}

// --- package management (own packages only - enforced server-side) ---

/** GET /api/packages/manager/:managerId - includes drafts. */
export async function fetchManagerPackages(
  managerId: string
): Promise<CateringPackage[]> {
  return managerFetch<CateringPackage[]>(
    `/api/packages/manager/${encodeURIComponent(managerId)}`
  );
}

/** POST /api/packages - created with the caller as owner. */
export async function createManagerPackage(
  input: PackageInput
): Promise<CateringPackage> {
  return managerFetch<CateringPackage>("/api/packages", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/** PUT /api/packages/:id - partial update (incl. the whole menuItems array). */
export async function updateManagerPackage(
  id: string,
  input: Partial<PackageInput>
): Promise<CateringPackage> {
  return managerFetch<CateringPackage>(
    `/api/packages/${encodeURIComponent(id)}`,
    { method: "PUT", body: JSON.stringify(input) }
  );
}

/** DELETE /api/packages/:id - owner/admin only (403 otherwise). */
export async function deleteManagerPackage(id: string): Promise<void> {
  await managerFetch<null>(`/api/packages/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

// --- business profile ---

/** GET /api/auth/profile - the caller's own profile incl. business fields. */
export async function fetchBusinessProfile(): Promise<BusinessProfile> {
  return managerFetch<BusinessProfile>("/api/auth/profile");
}

/** PATCH /api/auth/profile - whitelisted business fields only. */
export async function updateBusinessProfile(
  input: Partial<
    Pick<
      BusinessProfile,
      "businessName" | "businessPhone" | "businessAddress" | "businessDescription"
    >
  >
): Promise<BusinessProfile> {
  return managerFetch<BusinessProfile>("/api/auth/profile", {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

/** Re-export so views can type status filters without a second import. */
export type { BookingStatus };
