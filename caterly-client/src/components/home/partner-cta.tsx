import Link from "next/link";
import { ArrowRight, ChefHat } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Catering partner CTA - invites caterers to join the platform. */
export default function PartnerCta() {
  return (
    <section className="bg-background pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-heading via-[#9d2459] to-brand px-6 py-14 text-center shadow-2xl shadow-brand/25 sm:px-12">
          {/* Decorative */}
          <div
            aria-hidden
            className="pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full bg-white/10 blur-2xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-white/10 blur-2xl"
          />

          <div className="relative mx-auto max-w-2xl">
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 text-white">
              <ChefHat className="h-7 w-7" aria-hidden />
            </span>
            <h2 className="mt-5 font-display text-3xl font-semibold text-white sm:text-4xl">
              Are you a catering partner?
            </h2>
            <p className="mt-3 text-pink-100/90 leading-relaxed">
              Reach thousands of event hosts, fill your calendar, and get paid
              on time - all through one dashboard.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Button
                render={<Link href="/contact" />}
                size="lg"
                className="rounded-full bg-white px-7 text-heading shadow-lg hover:bg-pink-50"
              >
                Become a partner
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
              </Button>
              <Button
                render={<Link href="/contact" />}
                variant="outline"
                size="lg"
                className="rounded-full border-white/40 px-7 text-white hover:bg-white/10 hover:text-white"
              >
                Talk to our team
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
