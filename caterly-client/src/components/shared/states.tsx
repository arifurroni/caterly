"use client";

/**
 * Reusable loading / error / empty states.
 * Used across the site so every data view handles all three cases.
 */
import { AlertTriangle, Inbox, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

/** Skeleton placeholder shaped like a grid of package cards. */
export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
      role="status"
      aria-label="Loading packages"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-2xl border border-border bg-card">
          <Skeleton className="aspect-[4/3] w-full rounded-none" />
          <div className="space-y-3 p-5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
            <div className="flex items-center justify-between pt-2">
              <Skeleton className="h-6 w-28" />
              <Skeleton className="h-9 w-24 rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Skeleton for a single package details page. */
export function PackageDetailSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12" role="status" aria-label="Loading package">
      <Skeleton className="mb-4 h-4 w-40" />
      <Skeleton className="mb-8 aspect-[16/7] w-full rounded-3xl" />
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-5/6" />
          <Skeleton className="h-40 w-full rounded-2xl" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-48 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

/** Error state with a retry button. */
export function ErrorState({
  title = "Something went wrong",
  message = "We couldn't load this content. Please check that the Caterly server is running and try again.",
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
}) {
  const router = useRouter();

  const handleRetry = () => {
    if (onRetry) onRetry();
    else router.refresh();
  };

  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-card px-6 py-14 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-muted text-brand">
        <AlertTriangle className="h-7 w-7" aria-hidden />
      </span>
      <div className="space-y-1">
        <h3 className="font-display text-xl text-heading">{title}</h3>
        <p className="max-w-md text-sm text-muted-foreground">{message}</p>
      </div>
      <Button
        onClick={handleRetry}
        variant="outline"
        className="rounded-full border-brand/30 text-brand hover:bg-muted hover:text-brand"
      >
        <RefreshCw className="mr-2 h-4 w-4" aria-hidden />
        Try again
      </Button>
    </div>
  );
}

/** Empty state - shown when a filter/search returns nothing. */
export function EmptyState({
  title = "Nothing here yet",
  message = "No results found. Try a different search or category.",
}: {
  title?: string;
  message?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-muted text-brand">
        <Inbox className="h-7 w-7" aria-hidden />
      </span>
      <div className="space-y-1">
        <h3 className="font-display text-xl text-heading">{title}</h3>
        <p className="max-w-md text-sm text-muted-foreground">{message}</p>
      </div>
    </div>
  );
}
