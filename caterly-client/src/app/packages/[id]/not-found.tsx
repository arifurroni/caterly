import Link from "next/link";
import { PackageSearch } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PackageNotFound() {
  return (
    <div className="flex flex-col items-center justify-center gap-5 bg-surface px-4 py-24 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand/10 text-brand">
        <PackageSearch className="h-8 w-8" aria-hidden />
      </span>
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-semibold text-heading">
          Package not found
        </h1>
        <p className="max-w-md text-body/80">
          This package may have been removed or the link is incorrect. Browse
          all of our packages to find your perfect menu.
        </p>
      </div>
      <Button
        render={<Link href="/packages" />}
        className="rounded-full bg-brand px-6 text-white hover:bg-brand-light"
      >
        View all packages
      </Button>
    </div>
  );
}
