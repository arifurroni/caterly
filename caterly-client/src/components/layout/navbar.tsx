"use client";

/**
 * Site navbar: logo, navigation, login/register buttons,
 * and a user dropdown when signed in. Collapses into a sheet on mobile.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useState } from "react";
import { ChefHat, LayoutDashboard, LogOut, Menu, UserRound } from "lucide-react";
import { authClient, signOut } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import NavLink from "./nav-link";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/packages", label: "Packages" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact Us" },
];

// Full class strings (not composed) so Tailwind never has to resolve
// conflicting text-* utilities for the active vs inactive state.
const DESKTOP_ACTIVE = "rounded-full px-4 py-2 text-sm font-medium transition bg-muted text-brand";
const DESKTOP_INACTIVE =
  "rounded-full px-4 py-2 text-sm font-medium transition text-body hover:bg-muted hover:text-brand";
const MOBILE_ACTIVE = "rounded-xl px-4 py-3 text-base font-medium transition bg-muted text-brand";
const MOBILE_INACTIVE =
  "rounded-xl px-4 py-3 text-base font-medium transition text-body hover:bg-muted hover:text-brand";

export default function Navbar() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      router.push("/");
      router.refresh();
    } finally {
      setMobileOpen(false);
      setSigningOut(false);
    }
  };

  const authButtons = (
    <div className="flex items-center gap-2">
      <Button
        variant="ghost"
        render={<Link href="/login" />}
        className="rounded-full text-body hover:bg-muted hover:text-brand"
      >
        Log in
      </Button>
      <Button
        render={<Link href="/register" />}
        className="rounded-full bg-brand px-5 text-white shadow-sm hover:bg-brand-light"
      >
        Register
      </Button>
    </div>
  );

  const userMenu = session?.user ? (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="flex h-10 w-10 items-center justify-center rounded-full bg-brand font-semibold text-white transition hover:bg-brand-light focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        aria-label="Open account menu"
      >
        {(session.user.name || session.user.email || "?")
          .charAt(0)
          .toUpperCase()}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60 rounded-xl">
        {/* Base UI's GroupLabel needs a Menu.Group context */}
        <DropdownMenuGroup>
          <DropdownMenuLabel className="truncate font-normal">
            <span className="block truncate font-semibold text-heading">
              {session.user.name || "Account"}
            </span>
            <span className="block truncate text-xs text-muted-foreground">
              {session.user.email}
            </span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          render={<Link href="/dashboard" />}
          className="cursor-pointer"
        >
          <LayoutDashboard aria-hidden className="mr-2 h-4 w-4" />
          Dashboard
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={handleSignOut}
          disabled={signingOut}
          className="cursor-pointer text-destructive focus:text-destructive"
        >
          <LogOut aria-hidden className="mr-2 h-4 w-4" />
          {signingOut ? "Signing out…" : "Sign out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ) : (
    !isPending && authButtons
  );

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2" aria-label="Caterly home">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white">
            <ChefHat className="h-5 w-5" aria-hidden />
          </span>
          <span className="flex flex-col justify-center">
            <span className="font-display text-2xl font-semibold tracking-tight text-heading">
            Caterly
            </span>
            <span className="font-display text-xs font-semibold tracking-tight text-heading">
            Catering Made Simple
            </span>
          </span>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {NAV_LINKS.map((link) => (
            <Suspense
              key={link.href}
              fallback={
                <Link href={link.href} className={DESKTOP_INACTIVE}>
                  {link.label}
                </Link>
              }
            >
              <NavLink
                href={link.href}
                activeClass={DESKTOP_ACTIVE}
                inactiveClass={DESKTOP_INACTIVE}
              >
                {link.label}
              </NavLink>
            </Suspense>
          ))}
        </nav>

        {/* Desktop auth */}
        <div className="hidden md:block">{userMenu}</div>

        {/* Mobile trigger */}
        <div className="flex items-center gap-2 md:hidden">
          {session?.user ? userMenu : null}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-heading transition hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" aria-hidden />
          </SheetTrigger>
            <SheetContent side="right" className="flex w-72 flex-col gap-6 bg-background">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-white">
                    <ChefHat className="h-4 w-4" aria-hidden />
                  </span>
                  <span className="font-display text-xl text-heading">Caterly</span>
                </SheetTitle>
              </SheetHeader>

              <nav className="flex flex-col gap-1" aria-label="Mobile">
                {NAV_LINKS.map((link) => (
                  <Suspense
                    key={link.href}
                    fallback={
                      <Link href={link.href} className={MOBILE_INACTIVE}>
                        {link.label}
                      </Link>
                    }
                  >
                    <NavLink
                      href={link.href}
                      activeClass={MOBILE_ACTIVE}
                      inactiveClass={MOBILE_INACTIVE}
                      onClick={() => setMobileOpen(false)}
                    >
                      {link.label}
                    </NavLink>
                  </Suspense>
                ))}
              </nav>

              <Separator />

              {session?.user ? (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-3 px-1">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand font-semibold text-white">
                      {(session.user.name || session.user.email || "?")
                        .charAt(0)
                        .toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-heading">
                        {session.user.name || "Account"}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {session.user.email}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    render={<Link href="/dashboard" />}
                    className="justify-start rounded-full border-brand/30 text-brand hover:bg-muted hover:text-brand"
                    onClick={() => setMobileOpen(false)}
                  >
                    <LayoutDashboard aria-hidden className="mr-2 h-4 w-4" />
                    Dashboard
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleSignOut}
                    disabled={signingOut}
                    className="justify-start rounded-full border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <LogOut aria-hidden className="mr-2 h-4 w-4" />
                    {signingOut ? "Signing out…" : "Sign out"}
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <Button
                    variant="outline"
                    render={<Link href="/login" />}
                    className="w-full rounded-full border-brand/30 text-brand hover:bg-muted hover:text-brand"
                    onClick={() => setMobileOpen(false)}
                  >
                    <UserRound aria-hidden className="mr-2 h-4 w-4" />
                    Log in
                  </Button>
                  <Button
                    render={<Link href="/register" />}
                    className="w-full rounded-full bg-brand text-white hover:bg-brand-light"
                    onClick={() => setMobileOpen(false)}
                  >
                    Register
                  </Button>
                </div>
              )}
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
