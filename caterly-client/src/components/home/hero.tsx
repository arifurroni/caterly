"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, ChefHat, Star, Users } from "lucide-react";
import { Button } from "@/components/ui/button";

const STATS = [
  { value: "500+", label: "Events catered" },
  { value: "4.9", label: "Average rating" },
  { value: "60+", label: "Menu choices" },
];

/**
 * Homepage hero - headline, CTAs, catering imagery, quick stats.
 * Motion is limited to one gentle fade-in (no looping animation).
 */
export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-surface">
      {/* Soft decorative shapes */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 -right-32 h-96 w-96 rounded-full bg-brand/10 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-40 -left-24 h-80 w-80 rounded-full bg-brand-light/10 blur-3xl"
      />

      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
        {/* Copy */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-brand/25 bg-white px-4 py-1.5 text-sm font-medium text-brand shadow-sm">
            <ChefHat className="h-4 w-4" aria-hidden />
            Premium catering, booked online
          </span>

          <h1 className="mt-6 font-display text-4xl leading-[1.08] font-semibold tracking-tight text-heading sm:text-5xl lg:text-6xl">
            Catering that makes every event{" "}
            <span className="text-brand">unforgettable</span>
          </h1>

          <p className="mt-5 max-w-xl text-lg leading-relaxed text-body/85">
            From intimate dinners to grand weddings - browse curated packages,
            customise the menu, and let verified catering partners handle the rest.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button
              render={<Link href="/packages" />}
              size="lg"
              className="rounded-full bg-brand px-7 text-white shadow-lg shadow-brand/25 hover:bg-brand-light"
            >
              Browse Packages
              <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
            </Button>
            <Button
              render={<Link href="/contact" />}
              variant="outline"
              size="lg"
              className="rounded-full border-brand/30 bg-white px-7 text-heading hover:bg-muted hover:text-brand"
            >
              Plan Your Event
            </Button>
          </div>

          {/* Stats */}
          <dl className="mt-10 flex flex-wrap gap-8 border-t border-brand/15 pt-6">
            {STATS.map((stat) => (
              <div key={stat.label}>
                <dt className="sr-only">{stat.label}</dt>
                <dd className="font-display text-3xl font-semibold text-heading">
                  {stat.value}
                </dd>
                <dd className="text-sm text-muted-foreground">{stat.label}</dd>
              </div>
            ))}
          </dl>
        </motion.div>

        {/* Image */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.1, ease: "easeOut" }}
          className="relative"
        >
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-border shadow-2xl shadow-brand/15">
            <Image
              src="/images/hero.jpg"
              alt="Elegant catering service plating a dish at a premium event"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>

          {/* Floating rating card */}
          <div className="absolute -bottom-5 left-5 flex items-center gap-3 rounded-2xl border border-border bg-white px-4 py-3 shadow-xl">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-600">
              <Star className="h-5 w-5 fill-amber-500 text-amber-500" aria-hidden />
            </span>
            <div>
              <p className="text-sm font-semibold text-heading">4.9 / 5 rating</p>
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <Users className="h-3.5 w-3.5" aria-hidden />
                from 1,200+ happy hosts
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
