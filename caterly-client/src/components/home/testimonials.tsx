import { Star } from "lucide-react";
import SectionHeading from "@/components/shared/section-heading";

const TESTIMONIALS = [
  {
    quote:
      "Our wedding guests are still talking about the food. The tasting session, the custom menu, the service on the day - flawless.",
    name: "Amelia & Josh",
    role: "Wedding, 180 guests",
    initials: "A",
  },
  {
    quote:
      "We order the corporate lunch every week now. Punctual, labelled for allergies, and invoiced monthly. One less thing to manage.",
    name: "Rachel Kim",
    role: "Office Manager, NovaTech",
    initials: "R",
  },
  {
    quote:
      "The dessert table was the highlight of my daughter's birthday. Beautiful presentation and the macarons disappeared in minutes!",
    name: "Daniel Osei",
    role: "Birthday party, 60 guests",
    initials: "D",
  },
];

/** Customer testimonials. */
export default function Testimonials() {
  return (
    <section className="section-pad bg-background">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="Testimonials"
          title="Hosts who trusted us with their big day"
        />

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {TESTIMONIALS.map(({ quote, name, role, initials }) => (
            <figure
              key={name}
              className="flex flex-col rounded-2xl border border-border bg-card p-6"
            >
              <div
                role="img"
                className="flex gap-0.5 text-amber-500"
                aria-label="5 out of 5 stars"
              >
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-current" aria-hidden />
                ))}
              </div>
              <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-body/90">
                “{quote}”
              </blockquote>
              <figcaption className="mt-5 flex items-center gap-3 border-t border-border pt-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand/10 font-display font-semibold text-brand">
                  {initials}
                </span>
                <div>
                  <p className="text-sm font-semibold text-heading">{name}</p>
                  <p className="text-xs text-muted-foreground">{role}</p>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
