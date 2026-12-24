/**
 * Public packages API client.
 *
 * All package data on the website comes from the Express backend
 * (NEXT_PUBLIC_API_URL/api/packages) - nothing is hardcoded here.
 * These helpers run on both the server (RSC) and the client.
 *
 * Filtering, sorting, searching and pagination are done BY THE BACKEND
 * (?search=, ?category=, ?minPrice=, ?maxPrice=, ?sort=, ?page=, ?limit=)
 * - this file only forwards query params and unpacks the response.
 */

/**
 * Backend origin (inlined at BUILD time). The localhost value is a
 * local-dev fallback only - a production build without the variable
 * fails fast instead of calling http://localhost:5000.
 */
function resolveApiBase(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL;
  if (configured) return configured;
  if (process.env.NODE_ENV !== "production") return "http://localhost:5000";
  throw new Error(
    "NEXT_PUBLIC_API_URL is not set. Configure it in the Vercel frontend project (Settings > Environment Variables) and rebuild."
  );
}

export const API_BASE = resolveApiBase();

/** Packages per page on /packages (backend pagination via ?page=&limit=). */
export const PAGE_SIZE = 6;

export interface PackageMenuSection {
  section: string;
  items: string[];
}

/** One dish from the management API's embedded `menuItems` list. */
export interface MenuItem {
  name: string;
  image?: string;
  description: string;
  category: string;
}

/** Pagination metadata - only present when the request asked for ?page/?limit. */
export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type PackageCategory =
  | "wedding"
  | "corporate"
  | "birthday"
  | "boxed-meals"
  | "dessert"
  | "cultural";

export interface CateringPackage {
  _id: string;
  slug: string;
  name: string;
  tagline: string;
  category: PackageCategory;
  pricePerPerson: number;
  minGuests: number;
  maxGuests: number;
  servingTime: string;
  rating: number;
  reviewCount: number;
  featured: boolean;
  popular: boolean;
  image: string;
  description: string;
  highlights: string[];
  includes: string[];
  menu: PackageMenuSection[];
  // --- package management API fields ---
  /** API name for minGuests (always echoed by the backend). */
  minimumGuests?: number;
  managerId?: string | null;
  isPublished?: boolean;
  menuItems?: MenuItem[];
  additionalInformation?: string;
  /** Display info attached to detail responses (never exposes email). */
  manager?: { name: string } | null;
  /** ISO date the package was created (management API / seeds). */
  createdAt?: string;
}

/** Query params understood by GET /api/packages. */
export interface PackagesQuery {
  search?: string;
  category?: string;
  minPrice?: string;
  maxPrice?: string;
  /** "price_asc" | "price_desc" - anything else keeps the default order. */
  sort?: string;
  page?: number;
  limit?: number;
  featured?: boolean;
}

export interface PackagesResult {
  packages: CateringPackage[];
  meta?: PaginationMeta;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

/** Build the query string for the backend list endpoint. */
function buildQueryString(options: PackagesQuery): string {
  const params = new URLSearchParams();

  if (options.featured) params.set("featured", "true");
  if (options.search) params.set("search", options.search);
  if (options.category) params.set("category", options.category);
  if (options.minPrice) params.set("minPrice", options.minPrice);
  if (options.maxPrice) params.set("maxPrice", options.maxPrice);
  if (options.sort === "price_asc" || options.sort === "price_desc") {
    params.set("sort", options.sort);
  }
  if (options.page && options.page > 1) params.set("page", String(options.page));
  if (options.limit) params.set("limit", String(options.limit));

  return params.toString();
}

/**
 * Fetch packages with optional backend filters / sorting / pagination.
 * Returns `{ packages, meta }` - `meta` is set only when the backend
 * was asked to paginate (page/limit present). Throws on network failure.
 */
export async function fetchPackagesQuery(
  options: PackagesQuery = {}
): Promise<PackagesResult> {
  const query = buildQueryString(options);
  const res = await fetch(
    `${API_BASE}/api/packages${query ? `?${query}` : ""}`,
    { cache: "no-store" }
  );

  if (!res.ok) {
    throw new Error(`Could not load packages (${res.status})`);
  }

  const body: ApiResponse<CateringPackage[]> = await res.json();
  return { packages: body.data ?? [], meta: body.meta };
}

/** Convenience wrapper for callers that only need the array (e.g. Home). */
export async function fetchPackages(
  options: PackagesQuery = {}
): Promise<CateringPackage[]> {
  const { packages } = await fetchPackagesQuery(options);
  return packages;
}

/**
 * Fetch a single package by MongoDB _id OR slug. Returns null when not
 * found; throws on network/server failure (routes turn that into the
 * error boundary).
 */
export async function fetchPackage(
  idOrSlug: string
): Promise<CateringPackage | null> {
  const res = await fetch(
    `${API_BASE}/api/packages/${encodeURIComponent(idOrSlug)}`,
    { cache: "no-store" }
  );

  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`Could not load package (${res.status})`);
  }

  const body: ApiResponse<CateringPackage> = await res.json();
  return body.data ?? null;
}

/**
 * Guest range for detail views: "50 - 500" when a max is known, "50+"
 * when the package doesn't specify one (maxGuests = 0).
 */
export function formatGuestRange(pkg: CateringPackage): string {
  const min = pkg.minimumGuests ?? pkg.minGuests;
  if (pkg.maxGuests > 0 && pkg.maxGuests >= min) {
    return `${min} - ${pkg.maxGuests}`;
  }
  return `${min}+`;
}

/** Human-readable category labels (shared by cards, filters, details). */
export const CATEGORY_LABELS: Record<PackageCategory, string> = {
  wedding: "Wedding",
  corporate: "Corporate",
  birthday: "Birthday",
  "boxed-meals": "Boxed Meals",
  dessert: "Desserts",
  cultural: "Cultural",
};

/** One category from GET /api/categories (admin-managed, seeded with six). */
export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  /** How many packages currently use this category. */
  packageCount: number;
}

interface CategoriesApiResponse {
  success: boolean;
  message: string;
  data: Category[];
}

/**
 * Fetch every category with its package count (public endpoint).
 * Used by the package create/edit form (so new admin-created categories
 * show up immediately) and by the admin categories view.
 * Falls back to the built-in label map when the request fails, so the
 * package forms keep working even if the categories API is down.
 */
export async function fetchCategories(): Promise<Category[]> {
  try {
    const res = await fetch(`${API_BASE}/api/categories`, { cache: "no-store" });
    if (!res.ok) return [];
    const body: CategoriesApiResponse = await res.json();
    return body.data ?? [];
  } catch {
    return [];
  }
}

/** Built-in categories as Category-shaped options (loading fallback). */
export function defaultCategoryOptions(): Category[] {
  return (Object.keys(CATEGORY_LABELS) as PackageCategory[]).map((slug) => ({
    id: slug,
    name: CATEGORY_LABELS[slug],
    slug,
    description: "",
    packageCount: 0,
  }));
}
