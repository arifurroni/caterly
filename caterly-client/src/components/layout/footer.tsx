import Link from "next/link";
import { ChefHat } from "lucide-react";
import NewsletterForm from "./newsletter-form";

// lucide-react v1 no longer ships brand icons, so socials use inline SVGs
const SOCIAL_PATHS: Record<string, string> = {
  Instagram:
    "M12 2.2c3.2 0 3.6 0 4.9.1 1.2.1 1.8.2 2.2.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.4 1 .4 2.2.1 1.3.1 1.7.1 4.9s0 3.6-.1 4.9c-.1 1.2-.2 1.8-.4 2.2-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1 .4-2.2.4-1.3.1-1.7.1-4.9.1s-3.6 0-4.9-.1c-1.2-.1-1.8-.2-2.2-.4-.6-.2-1-.5-1.4-.9-.4-.4-.7-.8-.9-1.4-.2-.4-.4-1-.4-2.2C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.9c.1-1.2.2-1.8.4-2.2.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1-.4 2.2-.4C8.4 2.2 8.8 2.2 12 2.2Zm0 1.8c-3.1 0-3.5 0-4.8.1-1.1.1-1.7.2-2.1.4-.5.2-.9.4-1.2.8-.4.4-.6.7-.8 1.2-.2.4-.3 1-.4 2.1-.1 1.3-.1 1.7-.1 4.8s0 3.5.1 4.8c.1 1.1.2 1.7.4 2.1.2.5.4.9.8 1.2.4.4.7.6 1.2.8.4.2 1 .3 2.1.4 1.3.1 1.7.1 4.8.1s3.5 0 4.8-.1c1.1-.1 1.7-.2 2.1-.4.5-.2.9-.4 1.2-.8.4-.4.6-.7.8-1.2.2-.4.3-1 .4-2.1.1-1.3.1-1.7.1-4.8s0-3.5-.1-4.8c-.1-1.1-.2-1.7-.4-2.1-.2-.5-.4-.9-.8-1.2-.4-.4-.7-.6-1.2-.8-.4-.2-1-.3-2.1-.4-1.3-.1-1.7-.1-4.8-.1Zm0 3.1a4.9 4.9 0 1 1 0 9.8 4.9 4.9 0 0 1 0-9.8Zm0 8a3.1 3.1 0 1 0 0-6.2 3.1 3.1 0 0 0 0 6.2Zm6.3-8.2a1.1 1.1 0 1 1-2.3 0 1.1 1.1 0 0 1 2.3 0Z",
  Facebook:
    "M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.4v7A10 10 0 0 0 22 12Z",
  Twitter:
    "M18.9 2.2h3.3l-7.3 8.3 8.6 11.3h-6.7l-5.3-6.9-6 6.9H2.2l7.8-8.9L1.7 2.2h6.9l4.8 6.3 5.5-6.3Zm-1.2 17.7h1.8L7.6 4.1H5.6l12.1 15.8Z",
  LinkedIn:
    "M6.9 21H3.1V9h3.8v12ZM5 7.3A2.2 2.2 0 1 1 5 3a2.2 2.2 0 0 1 0 4.3ZM21 21h-3.8v-5.8c0-1.4 0-3.2-2-3.2s-2.3 1.5-2.3 3.1V21H9.2V9h3.6v1.6h.1c.5-.9 1.7-1.9 3.5-1.9 3.8 0 4.5 2.5 4.5 5.7V21Z",
};

const SOCIALS = [
  { href: "https://instagram.com", label: "Instagram", path: SOCIAL_PATHS.Instagram },
  { href: "https://facebook.com", label: "Facebook", path: SOCIAL_PATHS.Facebook },
  { href: "https://twitter.com", label: "Twitter", path: SOCIAL_PATHS.Twitter },
  { href: "https://linkedin.com", label: "LinkedIn", path: SOCIAL_PATHS.LinkedIn },
];

// Computed once at module scope so Next's prerender sees a stable value
const YEAR = new Date().getFullYear();

const PACKAGE_LINKS = [
  { href: "/packages?category=wedding", label: "Weddings" },
  { href: "/packages?category=corporate", label: "Corporate Events" },
  { href: "/packages?category=birthday", label: "Birthdays" },
  { href: "/packages?category=boxed-meals", label: "Boxed Meals" },
  { href: "/packages", label: "All Packages" },
];

const COMPANY_LINKS = [
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact Us" },
  { href: "/contact", label: "Become a Partner" },
  { href: "/packages", label: "Pricing" },
];

const SUPPORT_LINKS = [
  { href: "/contact", label: "Help Center" },
  { href: "/contact", label: "FAQs" },
  { href: "/contact", label: "Terms of Service" },
  { href: "/contact", label: "Privacy Policy" },
];

export default function Footer() {
  return (
    <footer className="mt-auto bg-heading text-pink-100">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-4 lg:grid-cols-5">
          {/* Brand */}
          <div className="col-span-2 lg:col-span-2">
            <Link href="/" className="flex items-center gap-2" aria-label="Caterly home">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white">
                <ChefHat className="h-5 w-5" aria-hidden />
              </span>
              <span className="font-display text-2xl font-semibold text-white">Caterly</span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-pink-100/80">
              Premium catering for weddings, corporate events, parties and private
              occasions - booked online, served beautifully.
            </p>
            <div className="mt-5 flex gap-3">
              {SOCIALS.map(({ href, label, path }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-pink-100 transition hover:bg-brand hover:text-white"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4" aria-hidden>
                    <path d={path} />
                  </svg>
                </a>
              ))}
            </div>
          </div>

          {/* Packages */}
          <nav aria-label="Packages">
            <h3 className="font-display text-base font-semibold text-white">Packages</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {PACKAGE_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-pink-100/80 transition hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Company */}
          <nav aria-label="Company">
            <h3 className="font-display text-base font-semibold text-white">Company</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {COMPANY_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-pink-100/80 transition hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Support */}
          <nav aria-label="Support">
            <h3 className="font-display text-base font-semibold text-white">Support</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {SUPPORT_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-pink-100/80 transition hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* Newsletter */}
        <div className="mt-12 rounded-2xl bg-white/10 p-6 md:flex md:items-center md:justify-between md:gap-8">
          <div className="mb-4 md:mb-0 md:max-w-sm">
            <h3 className="font-display text-lg font-semibold text-white">
              Get catering tips & offers
            </h3>
            <p className="mt-1 text-sm text-pink-100/80">
              Join the newsletter - one thoughtful email a month, no spam.
            </p>
          </div>
          <div className="w-full md:max-w-md">
            <NewsletterForm />
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/15 pt-6 text-xs text-pink-100/70 sm:flex-row">
          <p>© {YEAR} Caterly - Dhaka, Bangladesh. All rights reserved.</p>
          <p>
            Crafted with{" "}
            <span className="text-pink-200" aria-hidden>
              ♥
            </span>{" "}
            for unforgettable events
          </p>
        </div>
      </div>
    </footer>
  );
}
