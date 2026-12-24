"use client";

/**
 * Package browser - search, category & price filters, price sorting and
 * BACKEND pagination for the /packages page.
 *
 * Design: the URL is the single source of truth. Every control calls
 * router.replace(...) with the new query string; the server page re-runs,
 * queries the Express API with those params and passes fresh results down
 * as props. Nothing is filtered or sorted on the client.
 */
import {
  useEffect,
  useRef,
  useTransition,
  type ChangeEvent as ReactChangeEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Search, X } from "lucide-react";
import {
  CATEGORY_LABELS,
  type CateringPackage,
  type PackageCategory,
  type PaginationMeta,
} from "@/lib/packages-api";
import PackageCard from "@/components/packages/package-card";
import {
  CardGridSkeleton,
  EmptyState,
  ErrorState,
} from "@/components/shared/states";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const ALL = "all";
const DEBOUNCE_MS = 400;

/** Normalized filters read from the URL by the server page. */
export interface BrowserQuery {
  search: string;
  category: string;
  minPrice: string;
  maxPrice: string;
  /** "" (recommended) | "price_asc" | "price_desc" */
  sort: string;
  page: number;
}

interface PackageBrowserProps {
  query: BrowserQuery;
  /** Backend response; null means the server-side fetch failed. */
  data: { packages: CateringPackage[]; meta?: PaginationMeta } | null;
}

const SORT_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  { value: "", label: "Recommended" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
];

const CATEGORY_OPTIONS: PackageCategory[] = [
  "wedding",
  "corporate",
  "birthday",
  "boxed-meals",
  "dessert",
  "cultural",
];

export default function PackageBrowser({ query, data }: PackageBrowserProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  // Latest URL query, readable from debounced/event handlers.
  const queryRef = useRef(query);
  useEffect(() => {
    queryRef.current = query;
  }, [query]);

  // Uncontrolled inputs: keystrokes never re-render React state; the value
  // is read imperatively when navigating (avoids setState-in-effect).
  const searchRef = useRef<HTMLInputElement>(null);
  const minPriceRef = useRef<HTMLInputElement>(null);
  const maxPriceRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<number | null>(null);

  // Keep inputs in sync when the URL changes from OUTSIDE them (browser
  // back/forward). DOM writes only - no React state, no cascading render.
  useEffect(() => {
    const sync = (el: HTMLInputElement | null, value: string) => {
      if (el && document.activeElement !== el && el.value !== value) {
        el.value = value;
      }
    };
    sync(searchRef.current, query.search);
    sync(minPriceRef.current, query.minPrice);
    sync(maxPriceRef.current, query.maxPrice);
  }, [query.search, query.minPrice, query.maxPrice]);

  // Clear a pending debounce when the component unmounts.
  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    []
  );

  /** Build the target href for a full query state (empty params omitted). */
  const buildHref = (next: BrowserQuery): string => {
    const params = new URLSearchParams();
    if (next.search) params.set("search", next.search);
    if (next.category && next.category !== ALL) {
      params.set("category", next.category);
    }
    if (next.minPrice) params.set("minPrice", next.minPrice);
    if (next.maxPrice) params.set("maxPrice", next.maxPrice);
    if (next.sort) params.set("sort", next.sort);
    if (next.page > 1) params.set("page", String(next.page));
    const qs = params.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  };

  const currentHref = buildHref(query);

  /**
   * Single entry point for every filter change: merge the current URL
   * query with the freshest input values + the patch, restart at page 1
   * unless the patch picks the page itself, then replace the URL.
   */
  const applyPatch = (patch: Partial<BrowserQuery>) => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    const next: BrowserQuery = {
      ...queryRef.current,
      search: searchRef.current?.value.trim() ?? "",
      minPrice: minPriceRef.current?.value.trim() ?? "",
      maxPrice: maxPriceRef.current?.value.trim() ?? "",
      ...patch,
    };
    if (patch.page === undefined) next.page = 1;

    const href = buildHref(next);
    if (href === currentHref) return; // nothing changed - skip navigation

    startTransition(() => {
      router.replace(href, { scroll: false });
    });
  };

  /** Debounced apply for the three text inputs. */
  const handleInputChange = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      applyPatch({});
    }, DEBOUNCE_MS);
  };

  /** Enter in a text input applies immediately. */
  const handleInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    applyPatch({});
  };

  /** Price inputs accept digits only (keeps the URL params clean). */
  const handlePriceChange = (event: ReactChangeEvent<HTMLInputElement>) => {
    const el = event.currentTarget;
    const cleaned = el.value.replace(/[^\d]/g, "");
    if (cleaned !== el.value) el.value = cleaned;
    handleInputChange();
  };

  const clearFilters = () => {
    if (searchRef.current) searchRef.current.value = "";
    if (minPriceRef.current) minPriceRef.current.value = "";
    if (maxPriceRef.current) maxPriceRef.current.value = "";
    applyPatch({
      search: "",
      category: ALL,
      minPrice: "",
      maxPrice: "",
      sort: "",
      page: 1,
    });
  };

  const hasFilters = Boolean(
    query.search ||
      (query.category && query.category !== ALL) ||
      query.minPrice ||
      query.maxPrice ||
      query.sort ||
      query.page > 1
  );

  // Compact description of the non-search filters (shown next to Clear).
  const activeHint = [
    query.minPrice ? `min $${query.minPrice}` : "",
    query.maxPrice ? `max $${query.maxPrice}` : "",
    query.sort
      ? (SORT_OPTIONS.find((s) => s.value === query.sort)?.label ?? "")
      : "",
  ]
    .filter(Boolean)
    .join(" · ");

  const chipClass = (active: boolean) =>
    `rounded-full ${
      active
        ? "bg-brand text-white hover:bg-brand-light"
        : "border-border text-body hover:bg-muted hover:text-brand"
    }`;

  const packages = data?.packages ?? [];
  const meta = data?.meta;
  const total = meta?.total ?? packages.length;

  let content: ReactNode;
  if (isPending) {
    content = <CardGridSkeleton />;
  } else if (!data) {
    // Server-side fetch failed - ErrorState's default retry = router.refresh()
    content = (
      <ErrorState
        title="Couldn't load packages"
        message="We had trouble reaching the Caterly server. Make sure it's running on port 5000, then try again."
      />
    );
  } else if (packages.length === 0) {
    content = (
      <div className="space-y-5">
        <EmptyState
          title="No packages match your filters"
          message="Try a different category or price range, or clear your filters to see everything we offer."
        />
        <div className="flex justify-center">
          <Button
            variant="outline"
            onClick={clearFilters}
            className="rounded-full border-brand/30 text-brand hover:bg-muted hover:text-brand"
          >
            <X className="mr-1.5 h-4 w-4" aria-hidden />
            Clear filters
          </Button>
        </div>
      </div>
    );
  } else {
    content = (
      <>
        <p className="mb-4 text-sm text-muted-foreground" role="status">
          {total} package{total === 1 ? "" : "s"}
          {hasFilters ? (total === 1 ? " matches your filters" : " match your filters") : ""}
        </p>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {packages.map((pkg) => (
            <PackageCard key={pkg.slug} pkg={pkg} />
          ))}
        </div>

        {meta && meta.totalPages > 1 && (
          <nav
            className="mt-8 flex flex-wrap items-center justify-center gap-3"
            aria-label="Pagination"
          >
            <Button
              variant="outline"
              disabled={isPending || query.page <= 1}
              onClick={() => applyPatch({ page: Math.max(1, query.page - 1) })}
              className="rounded-full"
            >
              <ArrowLeft className="mr-1.5 h-4 w-4" aria-hidden />
              Previous
            </Button>
            <span className="text-sm text-muted-foreground" role="status">
              Page {query.page} of {meta.totalPages}
            </span>
            <Button
              variant="outline"
              disabled={isPending || query.page >= meta.totalPages}
              onClick={() => applyPatch({ page: query.page + 1 })}
              className="rounded-full"
            >
              Next
              <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden />
            </Button>
          </nav>
        )}
      </>
    );
  }

  return (
    <>
      {/* Search bar - continues the page header surface */}
      <div className="bg-surface">
        <div className="mx-auto max-w-7xl px-4 pt-6 pb-14 sm:px-6">
          <div className="relative max-w-md">
            <Search
              className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              ref={searchRef}
              defaultValue={query.search}
              onChange={handleInputChange}
              onKeyDown={handleInputKeyDown}
              placeholder="Search packages or dishes…"
              aria-label="Search packages"
              className="h-11 rounded-full border-border bg-white pl-9"
            />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        {/* Toolbar: category filter + price sorting + clear */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Filter by category"
          >
            <Button
              variant={query.category === ALL || !query.category ? "default" : "outline"}
              aria-pressed={query.category === ALL || !query.category}
              onClick={() => applyPatch({ category: ALL })}
              className={chipClass(query.category === ALL || !query.category)}
            >
              All
            </Button>
            {CATEGORY_OPTIONS.map((c) => (
              <Button
                key={c}
                variant={query.category === c ? "default" : "outline"}
                aria-pressed={query.category === c}
                onClick={() => applyPatch({ category: c })}
                className={chipClass(query.category === c)}
              >
                {CATEGORY_LABELS[c]}
              </Button>
            ))}
          </div>

          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Sort by price"
          >
            <span className="mr-1 text-xs font-semibold tracking-widest text-muted-foreground uppercase">
              Sort
            </span>
            {SORT_OPTIONS.map((option) => (
              <Button
                key={option.value || "recommended"}
                variant={query.sort === option.value ? "default" : "outline"}
                aria-pressed={query.sort === option.value}
                onClick={() => applyPatch({ sort: option.value })}
                className={chipClass(query.sort === option.value)}
              >
                {option.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Price range (min + max per person) */}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
            Price / person
          </span>
          <span className="relative inline-flex">
            <span
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-muted-foreground"
            >
              $
            </span>
            <Input
              ref={minPriceRef}
              defaultValue={query.minPrice}
              onChange={handlePriceChange}
              onKeyDown={handleInputKeyDown}
              inputMode="numeric"
              placeholder="Min"
              aria-label="Minimum price per person"
              className="h-9 w-28 rounded-full border-border bg-white pl-7"
            />
          </span>
          <span aria-hidden className="text-muted-foreground">
            –
          </span>
          <span className="relative inline-flex">
            <span
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-muted-foreground"
            >
              $
            </span>
            <Input
              ref={maxPriceRef}
              defaultValue={query.maxPrice}
              onChange={handlePriceChange}
              onKeyDown={handleInputKeyDown}
              inputMode="numeric"
              placeholder="Max"
              aria-label="Maximum price per person"
              className="h-9 w-28 rounded-full border-border bg-white pl-7"
            />
          </span>
        </div>

        {/* Active filters + clear */}
        {hasFilters && (
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={clearFilters}
              className="rounded-full border-brand/30 text-brand hover:bg-muted hover:text-brand"
            >
              <X className="mr-1.5 h-3.5 w-3.5" aria-hidden />
              Clear filters
            </Button>
            {activeHint && meta && !isPending && (
              <span className="text-xs text-muted-foreground">{activeHint}</span>
            )}
          </div>
        )}

        {/* Results / states */}
        <div className="mt-6">{content}</div>
      </div>
    </>
  );
}
