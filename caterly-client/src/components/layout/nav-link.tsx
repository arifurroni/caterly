"use client";

/**
 * Nav link that styles itself active for the current path.
 * Kept as a small leaf so the rest of the navbar can prerender;
 * the caller wraps it in <Suspense> (Next.js instant-navigation rule
 * for usePathname on dynamic routes).
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

type NavLinkProps = {
  href: string;
  /** Full class string applied when the link is active */
  activeClass: string;
  /** Full class string applied when the link is inactive */
  inactiveClass: string;
  onClick?: () => void;
  children: ReactNode;
};

export default function NavLink({
  href,
  activeClass,
  inactiveClass,
  onClick,
  children,
}: NavLinkProps) {
  const pathname = usePathname();
  const isActive = href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <Link
      href={href}
      onClick={onClick}
      className={isActive ? activeClass : inactiveClass}
      aria-current={isActive ? "page" : undefined}
    >
      {children}
    </Link>
  );
}
