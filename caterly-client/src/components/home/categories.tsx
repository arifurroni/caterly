import Link from "next/link";
import {
  BriefcaseBusiness,
  Cake,
  Candy,
  Gem,
  Package,
  Sparkles,
} from "lucide-react";
import SectionHeading from "@/components/shared/section-heading";

const CATEGORIES = [
  {
    label: "Weddings",
    href: "/packages?category=wedding",
    icon: Gem,
    description: "Multi-course wedding feasts",
  },
  {
    label: "Corporate",
    href: "/packages?category=corporate",
    icon: BriefcaseBusiness,
    description: "Meetings, lunches & conferences",
  },
  {
    label: "Birthdays",
    href: "/packages?category=birthday",
    icon: Cake,
    description: "Buffets & dessert tables",
  },
  {
    label: "Boxed Meals",
    href: "/packages?category=boxed-meals",
    icon: Package,
    description: "Individual gourmet boxes",
  },
  {
    label: "Desserts",
    href: "/packages?category=dessert",
    icon: Candy,
    description: "Sweet tables & drink bars",
  },
  {
    label: "Cultural",
    href: "/packages?category=cultural",
    icon: Sparkles,
    description: "Traditional family-style feasts",
  },
];

/** Popular catering categories - links into filtered package listings. */
export default function Categories() {
  return (
    <section className="section-pad bg-surface">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Popular categories"
          title="Find the perfect fit for your event"
          description="Every occasion deserves its own menu. Start with a category."
        />

        <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORIES.map(({ label, href, icon: Icon, description }) => (
            <Link
              key={label}
              href={href}
              className="group flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-4 py-6 text-center transition duration-300 hover:-translate-y-1 hover:border-brand/40 hover:shadow-lg hover:shadow-brand/10"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-brand transition group-hover:bg-brand group-hover:text-white">
                <Icon className="h-6 w-6" aria-hidden />
              </span>
              <span className="font-display text-base font-semibold text-heading">
                {label}
              </span>
              <span className="text-xs leading-snug text-muted-foreground">
                {description}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
