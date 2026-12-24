import { CardGridSkeleton } from "@/components/shared/states";

export default function PackagesLoading() {
  return (
    <div className="section-pad bg-background">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-8 space-y-3">
          <div className="h-4 w-28 animate-pulse rounded bg-muted" />
          <div className="h-10 w-72 animate-pulse rounded bg-muted" />
          <div className="h-5 w-96 max-w-full animate-pulse rounded bg-muted" />
        </div>
        <CardGridSkeleton />
      </div>
    </div>
  );
}
