import { CalendarCheck, ChefHat, ClipboardList, CreditCard } from "lucide-react";
import SectionHeading from "@/components/shared/section-heading";

const STEPS = [
  {
    icon: ClipboardList,
    title: "Choose a package",
    description: "Browse packages by event type, guest count and budget.",
  },
  {
    icon: ChefHat,
    title: "Customise the menu",
    description: "Adjust courses, dietary options and service style with your chef.",
  },
  {
    icon: CreditCard,
    title: "Confirm & pay securely",
    description: "Lock your date with secure online payment via SSLCommerz.",
  },
  {
    icon: CalendarCheck,
    title: "We cook & serve",
    description: "Our team arrives early, sets up, and leaves your venue spotless.",
  },
];

/** How Caterly Works - the 4-step booking journey. */
export default function HowItWorks() {
  return (
    <section className="section-pad bg-background">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="How Caterly works"
          title="From browsing to banquet in four steps"
          description="No phone tag, no guesswork - a clear path from first click to last plate."
        />

        <ol className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ icon: Icon, title, description }, index) => (
            <li
              key={title}
              className="relative rounded-2xl border border-border bg-card p-6"
            >
              <span className="absolute top-5 right-5 font-display text-4xl font-semibold text-brand/15">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand/10 text-brand">
                <Icon className="h-6 w-6" aria-hidden />
              </span>
              <h3 className="mt-4 font-display text-lg font-semibold text-heading">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
