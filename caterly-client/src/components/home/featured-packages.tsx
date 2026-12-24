import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import { ArrowRight } from "lucide-react";
import { fetchPackages } from "@/lib/packages-api";
import PackageCard from "@/components/packages/package-card";
import SectionHeading from "@/components/shared/section-heading";
import { CardGridSkeleton, EmptyState, ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";

/**
 * Featured packages - loaded LIVE from the Express backend.
 * - Suspense  -> skeleton while fetching
 * - try/catch -> error state with retry
 * - empty     -> friendly empty state
 */
async function FeaturedPackageList() {
  // Defer the backend read to request time. Next's fetch instrumentation reads
  // the clock, which Cache Components rejects while prerendering (blocking
  // route error on Date.now()). The Suspense above keeps the static shell
  // intact; io() resolves immediately on real requests.
  await io();

  // Fetch first, render after - avoids JSX inside try/catch
  const packages = await fetchPackages({ featured: true }).catch(() => null);

  if (packages === null) {
    return <ErrorState title="Couldn't load featured packages" />;
  }

  if (packages.length === 0) {
    return (
      <EmptyState
        title="No featured packages yet"
        message="Our featured packages will appear here as soon as they are published."
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {packages.map((pkg) => (
        <PackageCard key={pkg.slug} pkg={pkg} />
      ))}
    </div>
  );
}

export default function FeaturedPackages() {
  return (
    <section className="section-pad bg-background">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <SectionHeading
            align="left"
            eyebrow="Featured packages"
            title="Loved by hosts, crafted by pros"
            description="Hand-picked catering packages with transparent per-person pricing - updated live from our partners."
          />
          <Button
            render={<Link href="/packages" />}
            variant="outline"
            className="hidden rounded-full border-brand/30 text-brand hover:bg-muted hover:text-brand sm:inline-flex"
          >
            View all packages
            <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
          </Button>
        </div>

        <Suspense fallback={<CardGridSkeleton count={3} />}>
          <FeaturedPackageList />
        </Suspense>

        <div className="mt-8 text-center sm:hidden">
          <Button
            render={<Link href="/packages" />}
            variant="outline"
            className="rounded-full border-brand/30 text-brand hover:bg-muted hover:text-brand"
          >
            View all packages
            <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
          </Button>
        </div>
      </div>
    </section>
  );
}
