import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock, Star, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CATEGORY_LABELS, type CateringPackage } from "@/lib/packages-api";

/**
 * Reusable package card - used on Home and the Packages page.
 * Pure server component (no hooks) so it can render anywhere.
 * Navigation happens only through the "View Details" button so the
 * card can host other content without nested interactive elements.
 */
export default function PackageCard({ pkg }: { pkg: CateringPackage }) {
  const minimumGuests = pkg.minimumGuests ?? pkg.minGuests;

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-brand/10">
      {/* Image */}
      <div className="relative aspect-[4/3] overflow-hidden">
        <Image
          src={pkg.image}
          alt={pkg.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
        <Badge className="absolute top-3 left-3 rounded-full bg-white/95 text-heading shadow-sm hover:bg-white">
          {CATEGORY_LABELS[pkg.category] ?? pkg.category}
        </Badge>
        {pkg.popular && (
          <Badge className="absolute top-3 right-3 rounded-full bg-brand text-white shadow-sm hover:bg-brand-light">
            Popular
          </Badge>
        )}
        <div className="absolute bottom-3 left-3 flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden />
          {pkg.rating.toFixed(1)}
          <span className="text-white/70">({pkg.reviewCount})</span>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-lg font-semibold text-heading transition group-hover:text-brand">
          {pkg.name}
        </h3>
        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
          {pkg.description}
        </p>

        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-body/80">
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5 text-brand" aria-hidden />
            Min {minimumGuests} guests
          </span>
          {pkg.servingTime && (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-brand" aria-hidden />
              {pkg.servingTime}
            </span>
          )}
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-border pt-4">
          <div>
            <span className="text-xs text-muted-foreground">From</span>
            <p className="font-display text-xl font-semibold text-heading">
              ${pkg.pricePerPerson}
              <span className="text-sm font-normal text-muted-foreground">/person</span>
            </p>
          </div>
          <Button
            render={<Link href={`/packages/${pkg.slug}`} />}
            variant="outline"
            className="rounded-full border-brand/30 px-4 text-brand hover:bg-brand hover:text-white"
          >
            View Details
            <ArrowRight
              className="ml-1.5 h-4 w-4 transition group-hover:translate-x-1"
              aria-hidden
            />
          </Button>
        </div>
      </div>
    </div>
  );
}
