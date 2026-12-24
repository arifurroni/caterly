"use client";

/** Route error boundary for package details (e.g. backend down). */
import { ErrorState } from "@/components/shared/states";

export default function PackageError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="section-pad bg-background">
      <div className="mx-auto max-w-3xl px-4">
        <ErrorState
          title="Couldn't load this package"
          message="We had trouble reaching the Caterly server. Make sure it's running on port 5000, then try again."
          onRetry={reset}
        />
      </div>
    </div>
  );
}
