import Image from "next/image";
import Link from "next/link";
import { HeartHandshake, Lightbulb, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import SectionHeading from "@/components/shared/section-heading";

const VALUES = [
  {
    icon: Sparkles,
    title: "Quality first",
    description:
      "We taste everything we list. If a dish wouldn't impress our own families, it doesn't make the menu.",
  },
  {
    icon: HeartHandshake,
    title: "Hospitality at scale",
    description:
      "Warm, personal service whether you're hosting 15 guests or 1,500 - the standard never drops.",
  },
  {
    icon: ShieldCheck,
    title: "Honest & secure",
    description:
      "Clear pricing, verified partners and secure SSLCommerz payments. No surprises on your invoice.",
  },
  {
    icon: Lightbulb,
    title: "Always improving",
    description:
      "Every event teaches us something. We feed the lessons straight back into the platform.",
  },
];

const STATS = [
  { value: "500+", label: "Events served" },
  { value: "120+", label: "Partner caterers" },
  { value: "4.9", label: "Average rating" },
  { value: "24h", label: "Support response" },
];

export default function AboutPage() {
  return (
    <div className="bg-background">
      {/* Intro */}
      <div className="bg-surface">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-20">
          <div>
            <p className="text-sm font-semibold tracking-widest text-brand uppercase">
              About us
            </p>
            <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-heading sm:text-5xl">
              Great events begin with great food
            </h1>
            <p className="mt-5 leading-relaxed text-body/85">
              Caterly was born from a simple frustration: booking a caterer
              shouldn&apos;t take dozens of calls, vague quotes and crossed
              fingers. We bring professional catering online - transparent
              packages, verified chefs and one clear booking flow.
            </p>
            <p className="mt-4 leading-relaxed text-body/85">
              Today we connect hosts with carefully vetted catering partners for
              weddings, corporate events, birthdays and cultural celebrations -
              all backed by real reviews and secure payments.
            </p>
            <Button
              render={<Link href="/packages" />}
              className="mt-7 rounded-full bg-brand px-6 text-white hover:bg-brand-light"
            >
              Explore our packages
            </Button>
          </div>

          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-border shadow-xl shadow-brand/10">
            <Image
              src="/images/about.jpg"
              alt="A spread of Caterly's signature curries, rice and fresh sides"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </div>
      </div>

      {/* Stats */}
      <section className="border-b border-border bg-background">
        <dl className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-4 py-12 sm:px-6 lg:grid-cols-4">
          {STATS.map((stat) => (
            <div key={stat.label} className="text-center">
              <dt className="sr-only">{stat.label}</dt>
              <dd className="font-display text-4xl font-semibold text-brand">
                {stat.value}
              </dd>
              <dd className="mt-1 text-sm text-muted-foreground">{stat.label}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Values */}
      <section className="section-pad">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading
            eyebrow="Our values"
            title="What we stand for"
            description="Four principles guide every package we publish and every event we serve."
          />
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2">
            {VALUES.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="flex gap-4 rounded-2xl border border-border bg-card p-6"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                  <Icon className="h-6 w-6" aria-hidden />
                </span>
                <div>
                  <h3 className="font-display text-lg font-semibold text-heading">
                    {title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="pb-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="rounded-3xl border border-border bg-surface px-6 py-12 text-center">
            <h2 className="font-display text-3xl font-semibold text-heading">
              Hungry for more?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-body/80">
              Browse the full menu or tell us about your event - we&apos;ll
              match you with the right catering partner within 24 hours.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Button
                render={<Link href="/packages" />}
                className="rounded-full bg-brand px-6 text-white hover:bg-brand-light"
              >
                Browse packages
              </Button>
              <Button
                render={<Link href="/contact" />}
                variant="outline"
                className="rounded-full border-brand/30 bg-white text-heading hover:bg-muted hover:text-brand"
              >
                Contact us
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
