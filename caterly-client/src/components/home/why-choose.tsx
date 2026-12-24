import {
  BadgeCheck,
  Headphones,
  RefreshCcw,
  Receipt,
  ShieldCheck,
  UtensilsCrossed,
} from "lucide-react";
import SectionHeading from "@/components/shared/section-heading";

const REASONS = [
  {
    icon: BadgeCheck,
    title: "Verified partners",
    description:
      "Every caterer is background-checked and reviewed by real customers before joining.",
  },
  {
    icon: Receipt,
    title: "Transparent pricing",
    description:
      "Per-person prices with no hidden setup or service fees - what you see is what you pay.",
  },
  {
    icon: UtensilsCrossed,
    title: "Customisable menus",
    description:
      "Adapt any package for dietary needs, cultural traditions and your own family recipes.",
  },
  {
    icon: ShieldCheck,
    title: "Secure payments",
    description:
      "Payments run through SSLCommerz with bank-grade encryption and buyer protection.",
  },
  {
    icon: RefreshCcw,
    title: "Free date changes",
    description:
      "Plans shift. Reschedule up to 7 days before your event at no extra cost.",
  },
  {
    icon: Headphones,
    title: "Real human support",
    description:
      "A dedicated event coordinator stays with you from booking to the last toast.",
  },
];

/** Why Choose Caterly - trust & differentiators. */
export default function WhyChooseCaterly() {
  return (
    <section className="section-pad bg-surface">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Why choose Caterly"
          title="Catering without the usual stress"
          description="We handle the details that make events succeed - so you can be a guest at your own party."
        />

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {REASONS.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="group rounded-2xl border border-border bg-card p-6 transition duration-300 hover:border-brand/40 hover:shadow-lg hover:shadow-brand/10"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand text-white transition group-hover:scale-105">
                <Icon className="h-6 w-6" aria-hidden />
              </span>
              <h3 className="mt-4 font-display text-lg font-semibold text-heading">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
