import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  ArrowLeft,
  Check,
  Clock,
  Star,
  User,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import {
  CATEGORY_LABELS,
  fetchPackage,
  formatGuestRange,
} from "@/lib/packages-api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import BookingForm from "@/components/packages/booking-form";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  try {
    const pkg = await fetchPackage(id);
    if (!pkg) return { title: "Package not found - Caterly" };
    return {
      title: `${pkg.name} - Caterly`,
      description: pkg.tagline || pkg.description.slice(0, 160),
    };
  } catch {
    return { title: "Package - Caterly" };
  }
}

export default async function PackageDetailsPage({ params }: PageProps) {
  const { id } = await params;

  // Accepts a MongoDB _id or a slug -> 404 -> not-found.tsx
  const pkg = await fetchPackage(id);
  if (!pkg) notFound();

  const managerName = pkg.manager?.name || "Caterly Culinary Team";
  const listedOn = pkg.createdAt
    ? new Date(pkg.createdAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : null;

  return (
    <div className="bg-background">
      {/* Banner */}
      <div className="bg-surface">
        <div className="mx-auto max-w-7xl px-4 pt-8 pb-10 sm:px-6">
          <Link
            href="/packages"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            All packages
          </Link>

          <div className="relative mt-5 aspect-16/7 overflow-hidden rounded-3xl border border-border">
            <Image
              src={pkg.image}
              alt={pkg.name}
              fill
              priority
              sizes="(max-width: 1280px) 100vw, 1200px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-linear-to-t from-black/45 via-black/10 to-transparent" />
            <div className="absolute bottom-5 left-5 flex flex-wrap items-center gap-2">
              <Badge className="rounded-full bg-white/95 text-heading hover:bg-white">
                {CATEGORY_LABELS[pkg.category] ?? pkg.category}
              </Badge>
              {pkg.popular && (
                <Badge className="rounded-full bg-brand text-white hover:bg-brand-light">
                  Popular
                </Badge>
              )}
              <span className="inline-flex items-center gap-1 rounded-full bg-black/45 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden />
                {pkg.rating.toFixed(1)} · {pkg.reviewCount} reviews
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-3">
        {/* Main */}
        <div className="lg:col-span-2">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-heading sm:text-4xl">
            {pkg.name}
          </h1>
          {pkg.tagline && <p className="mt-2 text-lg text-body/85">{pkg.tagline}</p>}

          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-body/80">
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-4 w-4 text-brand" aria-hidden />
              {formatGuestRange(pkg)} guests
            </span>
            {pkg.servingTime && (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-brand" aria-hidden />
                {pkg.servingTime}
              </span>
            )}
            {listedOn && (
              <span className="inline-flex items-center gap-1.5">
                <Star className="h-4 w-4 text-brand" aria-hidden />
                Listed {listedOn}
              </span>
            )}
          </div>

          <p className="mt-6 leading-relaxed text-body/90">{pkg.description}</p>

          {/* Highlights */}
          {pkg.highlights?.length > 0 && (
            <>
              <h2 className="mt-10 font-display text-xl font-semibold text-heading">
                Why you&apos;ll love it
              </h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {pkg.highlights.map((highlight) => (
                  <li key={highlight} className="flex items-start gap-2.5 text-sm text-body/90">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
                      <Check className="h-3 w-3" aria-hidden />
                    </span>
                    {highlight}
                  </li>
                ))}
              </ul>
            </>
          )}

          {/* Includes */}
          {pkg.includes?.length > 0 && (
            <>
              <h2 className="mt-10 font-display text-xl font-semibold text-heading">
                What&apos;s included
              </h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {pkg.includes.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-body/90">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
                      <Check className="h-3 w-3" aria-hidden />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </>
          )}

          {/* Sample menu (website seed data) */}
          {pkg.menu?.length > 0 && (
            <>
              <h2 className="mt-10 font-display text-xl font-semibold text-heading">
                Sample menu
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {pkg.menu.map((section) => (
                  <div
                    key={section.section}
                    className="rounded-2xl border border-border bg-card p-5"
                  >
                    <h3 className="font-display text-base font-semibold text-brand">
                      {section.section}
                    </h3>
                    <ul className="mt-3 space-y-2 text-sm text-body/90">
                      {section.items.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <span
                            aria-hidden
                            className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand/50"
                          />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Included menu items (management API data) */}
          {pkg.menuItems && pkg.menuItems.length > 0 && (
            <>
              <h2 className="mt-10 font-display text-xl font-semibold text-heading">
                Included menu items
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {pkg.menuItems.map((item) => (
                  <div
                    key={item.name}
                    className="flex gap-4 rounded-2xl border border-border bg-card p-4"
                  >
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-muted">
                      {item.image ? (
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-brand">
                          <UtensilsCrossed className="h-6 w-6" aria-hidden />
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-sm font-semibold text-heading">
                          {item.name}
                        </h3>
                        <Badge
                          variant="outline"
                          className="rounded-full px-2 text-[11px] text-brand"
                        >
                          {item.category}
                        </Badge>
                      </div>
                      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                        {item.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Additional information */}
          {pkg.additionalInformation && (
            <>
              <h2 className="mt-10 font-display text-xl font-semibold text-heading">
                Additional information
              </h2>
              <p className="mt-4 leading-relaxed text-body/90">
                {pkg.additionalInformation}
              </p>
            </>
          )}

          {/* Booking form */}
          <section
            id="book"
            className="mt-12 rounded-3xl border border-border bg-surface p-6 sm:p-8"
          >
            <h2 className="font-display text-xl font-semibold text-heading">
              Book this package
            </h2>
            <p className="mt-2 text-sm text-body/80">
              Tell us about your event - it stays Pending until{" "}
              {managerName} confirms the date. The total is calculated from
              this package&apos;s price per person.
            </p>
            <div className="mt-6">
              <BookingForm
                packageId={String(pkg._id)}
                minGuests={pkg.minimumGuests ?? pkg.minGuests}
                maxGuests={pkg.maxGuests}
                pricePerPerson={pkg.pricePerPerson}
              />
            </div>
          </section>
        </div>

        {/* Booking card */}
        <aside className="lg:col-span-1">
          <div className="sticky top-24 rounded-2xl border border-border bg-card p-6 shadow-lg shadow-brand/5">
            <p className="text-sm text-muted-foreground">Price per person</p>
            <p className="font-display text-4xl font-semibold text-heading">
              ${pkg.pricePerPerson}
              <span className="text-base font-normal text-muted-foreground"> /person</span>
            </p>

            <Separator className="my-5" />

            <dl className="space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Guests</dt>
                <dd className="font-medium text-heading">{formatGuestRange(pkg)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Service</dt>
                <dd className="font-medium text-heading">
                  {pkg.servingTime || "Flexible"}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Rating</dt>
                <dd className="inline-flex items-center gap-1 font-medium text-heading">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden />
                  {pkg.rating.toFixed(1)} ({pkg.reviewCount})
                </dd>
              </div>
            </dl>

            {/* Manager information */}
            <div className="mt-5 rounded-xl bg-muted/60 p-4">
              <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                Package manager
              </p>
              <p className="mt-2 flex items-center gap-2 text-sm font-medium text-heading">
                <User className="h-4 w-4 shrink-0 text-brand" aria-hidden />
                {managerName}
              </p>
            </div>

            <Button
              render={<Link href={`/contact?package=${pkg.slug}`} />}
              size="lg"
              className="mt-6 w-full rounded-full bg-brand text-white shadow-lg shadow-brand/25 hover:bg-brand-light"
            >
              Request this package
            </Button>
            <p className="mt-3 text-center text-xs text-muted-foreground">
              Free date changes up to 7 days before your event
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
