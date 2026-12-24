/**
 * Admin dashboard API client - talks to the Express backend's
 * admin-only endpoints (/api/admin/*) plus the public categories read.
 *
 * Same JWT flow as lib/manager-api.ts: ask BetterAuth for a token and
 * send it as `Authorization: Bearer <token>`. EVERY /api/admin/* route
 * is guarded server-side by requireRole("admin"), so a non-admin
 * session receives 403 here as AdminApiError (status attached).
 *
 * Package create/edit/delete deliberately reuses the existing
 * /api/packages endpoints (admin is allowed on all of them) - see
 * lib/manager-api.ts. This file only adds what didn't exist yet.
 */
import { getAuthToken, API_BASE } from "@/lib/api";
import type { Booking, BookingStatus, PaymentStatus } from "@/lib/booking-api";
import type { CateringPackage, Category, MenuItem, PackageCategory } from "@/lib/packages-api";
import type {
  EventStatus,
  ManagerBooking,
  ManagerBookingsStat,
  MonthlyRevenueRow,
  PackageInput,
  PopularPackage,
  StatusCount,
} from "@/lib/manager-api";

export type UserRole = "customer" | "manager" | "admin";
export type UserStatus = "active" | "inactive";

/** A user row from GET /api/admin/users (bookingCount = bookings made). */
export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  businessName: string;
  createdAt: string | null;
  bookingCount: number;
}

export interface AdminOverview {
  users: {
    total: number;
    customers: number;
    managers: number;
    admins: number;
    active: number;
    inactive: number;
  };
  packages: { total: number; published: number; drafts: number };
  bookings: {
    total: number;
    pending: number;
    confirmed: number;
    cancelled: number;
    completed: number;
  };
  categories: number;
  revenue: {
    /** total platform revenue booked (all non-cancelled bookings) */
    gross: number;
    collected: number;
    outstanding: number;
    awaitingTotal: number;
    awaitingCount: number;
  };
  /** [{ status, count }] - all three statuses always present */
  statusDistribution: StatusCount[];
  /** Last 12 months, oldest first, zero-filled */
  monthlyRevenue: MonthlyRevenueRow[];
  /** Top packages by booking count (empty array when no bookings) */
  popularPackages: PopularPackage[];
  /** Every manager (incl. zero-booking ones) + optional "Unassigned" */
  managers: ManagerBookingsStat[];
  recentBookings: ManagerBooking[];
}

/** A package row from GET /api/admin/packages (+ owning manager). */
export interface AdminPackage extends CateringPackage {
  manager: { id: string; name: string; businessName: string } | null;
}

export interface AdminPackagesQuery {
  search?: string;
  category?: string;
  status?: "published" | "draft";
}

export interface AdminUsersQuery {
  role?: UserRole;
  status?: UserStatus;
  search?: string;
}

export interface AdminBookingsQuery {
  status?: BookingStatus;
  search?: string;
}

export type PaymentStatusFilter = PaymentStatus;

export interface AdminTransactions {
  transactions: ManagerBooking[];
  totals: {
    gross: { total: number; count: number };
    paid: { total: number; count: number };
    pending: { total: number; count: number };
    failed: { total: number; count: number };
    outstanding: { total: number; count: number };
  };
}

export interface AdminTransactionsQuery {
  paymentStatus?: PaymentStatusFilter;
  search?: string;
}

/** Category create/edit body (server enforces 2-50 / <=200 chars). */
export interface CategoryInput {
  name: string;
  description?: string;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: string[];
}

/** Error with the HTTP status + server validation messages attached. */
export class AdminApiError extends Error {
  readonly status: number;
  readonly errors: string[];

  constructor(message: string, status: number, errors: string[] = []) {
    super(message);
    this.name = "AdminApiError";
    this.status = status;
    this.errors = errors;
  }
}

/**
 * Shared helper for every admin dashboard call - same JWT flow as
 * managerFetch. 401 (no/expired session) and 403 (not an admin)
 * arrive as AdminApiError with the status attached.
 */
async function adminFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await getAuthToken();
  if (!token) {
    throw new AdminApiError("Please log in to open the admin dashboard", 401);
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
    throw new AdminApiError(
      body?.message || `Request failed (${res.status})`,
      res.status,
      body?.errors ?? []
    );
  }

  return body.data;
}

/** Build a query string from defined, non-empty values only. */
function qs(params: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, value);
  }
  const str = search.toString();
  return str ? `?${str}` : "";
}

// --- platform statistics ---

/** GET /api/admin/overview - platform-wide numbers (admin only). */
export async function fetchAdminOverview(): Promise<AdminOverview> {
  return adminFetch<AdminOverview>("/api/admin/overview");
}

// --- user management ---

/** GET /api/admin/users?role=&search=&status= - all matching users. */
export async function fetchAdminUsers(query: AdminUsersQuery = {}): Promise<AdminUser[]> {
  return adminFetch<AdminUser[]>(
    `/api/admin/users${qs({
      role: query.role,
      status: query.status,
      search: query.search,
    })}`
  );
}

/** PATCH /api/admin/users/:id/role - change a user's role (never self). */
export async function changeUserRole(id: string, role: UserRole): Promise<AdminUser> {
  return adminFetch<AdminUser>(`/api/admin/users/${encodeURIComponent(id)}/role`, {
    method: "PATCH",
    body: JSON.stringify({ role }),
  });
}

/** PATCH /api/admin/users/:id/status - activate/deactivate (never self). */
export async function changeUserStatus(
  id: string,
  status: UserStatus
): Promise<AdminUser> {
  return adminFetch<AdminUser>(`/api/admin/users/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

// --- packages (all, incl. drafts) ---

/** GET /api/admin/packages?search=&category=&status= - every package. */
export async function fetchAdminPackages(
  query: AdminPackagesQuery = {}
): Promise<AdminPackage[]> {
  return adminFetch<AdminPackage[]>(
    `/api/admin/packages${qs({
      search: query.search,
      category: query.category,
      status: query.status,
    })}`
  );
}

// --- bookings + transactions (platform-wide) ---

/** GET /api/admin/bookings?status=&search= - every booking. */
export async function fetchAdminBookings(
  query: AdminBookingsQuery = {}
): Promise<ManagerBooking[]> {
  return adminFetch<ManagerBooking[]>(
    `/api/admin/bookings${qs({ status: query.status, search: query.search })}`
  );
}

/** GET /api/admin/transactions?paymentStatus=&search= - payments + totals. */
export async function fetchAdminTransactions(
  query: AdminTransactionsQuery = {}
): Promise<AdminTransactions> {
  return adminFetch<AdminTransactions>(
    `/api/admin/transactions${qs({
      paymentStatus: query.paymentStatus,
      search: query.search,
    })}`
  );
}

// --- categories (public read lives in packages-api.fetchCategories) ---

/** POST /api/admin/categories - create a category. */
export async function createCategory(input: CategoryInput): Promise<Category> {
  return adminFetch<Category>("/api/admin/categories", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

/** PATCH /api/admin/categories/:id - rename / edit description. */
export async function updateCategory(
  id: string,
  input: Partial<CategoryInput>
): Promise<Category> {
  return adminFetch<Category>(`/api/admin/categories/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

/** DELETE /api/admin/categories/:id - 409 while packages still use it. */
export async function deleteCategory(id: string): Promise<{ id: string; name: string }> {
  return adminFetch<{ id: string; name: string }>(
    `/api/admin/categories/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
}

/** Re-export so admin views can reuse the package form's types. */
export type { PackageInput, MenuItem, PackageCategory, Booking, EventStatus };
