import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Site-wide 404 page. */
export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center gap-5 bg-surface px-4 py-24 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand/10 text-brand">
        <Compass className="h-8 w-8" aria-hidden />
      </span>
      <div className="space-y-2">
        <p className="font-display text-6xl font-semibold text-brand">404</p>
        <h1 className="font-display text-3xl font-semibold text-heading">
          Page not found
        </h1>
        <p className="max-w-md text-body/80">
          The page you&apos;re looking for doesn&apos;t exist or has moved.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Button
          render={<Link href="/" />}
          className="rounded-full bg-brand px-6 text-white hover:bg-brand-light"
        >
          Back to home
        </Button>
        <Button
          render={<Link href="/packages" />}
          variant="outline"
          className="rounded-full border-brand/30 bg-white text-heading hover:bg-muted hover:text-brand"
        >
          Browse packages
        </Button>
      </div>
    </div>
  );
}
