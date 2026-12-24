/**
 * Packages listing page (Server Component).
 *
 * Reads the filter state from the URL (`searchParams`), queries the
 * Express backend with those params (search / category / price range /
 * sort / pagination all happen in MongoDB on the server side) and hands
 * the results to the client `PackageBrowser` for interactive controls.
 */
import { Suspense } from "react";
import PackageBrowser, {
  type BrowserQuery,
} from "@/components/packages/package-browser";
import { CardGridSkeleton } from "@/components/shared/states";
import {
  fetchPackagesQuery,
  PAGE_SIZE,
  type PackagesResult,
} from "@/lib/packages-api";

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

/** searchParams values may repeat (?a=1&a=2 -> string[]); take the first. */
const first = (value: string | string[] | undefined): string =>
  Array.isArray(value) ? (value[0] ?? "") : (value ?? "");

export default async function PackagesPage({ searchParams }: PageProps) {
  const sp = await searchParams;

  const query: BrowserQuery = {
    search: first(sp.search).trim(),
    category: first(sp.category).trim(),
    minPrice: first(sp.minPrice).trim(),
    maxPrice: first(sp.maxPrice).trim(),
    sort: first(sp.sort).trim(),
    page: Math.max(1, parseInt(first(sp.page), 10) || 1),
  };

  // One backend query per render - no client-side filtering anywhere.
  // A failed fetch (e.g. Express stopped) -> data null -> error state.
  let data: PackagesResult | null = null;
  try {
    data = await fetchPackagesQuery({ ...query, limit: PAGE_SIZE });
  } catch (error) {
    console.error("Failed to load packages:", error);
    data = null;
  }

  return (
    <div className="bg-background">
      {/* Static page header */}
      <div className="bg-surface">
        <div className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
          <p className="text-sm font-semibold tracking-widest text-brand uppercase">
            Our menus
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-heading sm:text-5xl">
            Catering packages
          </h1>
          <p className="mt-3 max-w-2xl text-body/80">
            Transparent per-person pricing, live availability and menus you can
            customise. Filter by event type or search for a dish.
          </p>
        </div>
      </div>

      {/* Filter controls read the URL via usePathname -> needs Suspense */}
      <Suspense
        fallback={
          <div className="bg-background">
            <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
              <CardGridSkeleton />
            </div>
          </div>
        }
      >
        <PackageBrowser query={query} data={data} />
      </Suspense>
    </div>
  );
}
