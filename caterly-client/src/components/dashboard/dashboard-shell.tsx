"use client";

/**
 * Dashboard shell: session guard + role-aware responsive sidebar.
 *
 * - proxy.ts already redirects cookie-less requests to /login; this
 *   shell additionally handles an expired/invalid session client-side.
 * - Admins get the 7-item admin nav and are kept inside
 *   /dashboard/admin; managers get the 6-item manager nav inside
 *   /dashboard/manager; customers get the 3-item customer nav inside
 *   /dashboard/customer (cross-area URLs redirect).
 * - Desktop: sticky sidebar under the site navbar (navbar is h-16).
 * - Mobile: sticky top bar + Sheet drawer with the same nav.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarCheck2,
  CalendarClock,
  ChefHat,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Tags,
  User,
  Users,
  Wallet,
} from "lucide-react";
import { authClient, signOut } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

const CUSTOMER_NAV = [
  { href: "/dashboard/customer", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/customer/bookings", label: "My bookings", icon: CalendarCheck2 },
  { href: "/dashboard/customer/profile", label: "Profile", icon: User },
] as const;

const MANAGER_NAV = [
  { href: "/dashboard/manager", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/manager/packages", label: "Packages", icon: Package },
  { href: "/dashboard/manager/bookings", label: "Bookings", icon: CalendarCheck2 },
  { href: "/dashboard/manager/events", label: "Events", icon: CalendarClock },
  { href: "/dashboard/manager/payments", label: "Payments", icon: Wallet },
  { href: "/dashboard/manager/profile", label: "Profile", icon: User },
] as const;

const ADMIN_NAV = [
  { href: "/dashboard/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/admin/managers", label: "Managers", icon: ChefHat },
  { href: "/dashboard/admin/customers", label: "Customers", icon: Users },
  { href: "/dashboard/admin/packages", label: "Packages", icon: Package },
  { href: "/dashboard/admin/categories", label: "Categories", icon: Tags },
  { href: "/dashboard/admin/bookings", label: "Bookings", icon: CalendarCheck2 },
  { href: "/dashboard/admin/transactions", label: "Transactions", icon: Wallet },
] as const;

type NavItem = { href: string; label: string; icon: typeof User };

const AREA_ROOTS = [
  "/dashboard/customer",
  "/dashboard/manager",
  "/dashboard/admin",
] as const;

function isActive(pathname: string, href: string): boolean {
  // Area root pages highlight only on an exact match (not on children)
  if ((AREA_ROOTS as readonly string[]).includes(href)) {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function SidebarNav({
  pathname,
  nav,
  onNavigate,
}: {
  pathname: string;
  nav: readonly NavItem[];
  onNavigate?: () => void;
}) {
  const router = useRouter();

  const handleSignOut = async () => {
    await signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 px-3 py-4">
        <span className="flex size-8 items-center justify-center rounded-lg bg-brand text-white">
          <ChefHat className="size-4" aria-hidden />
        </span>
        <div className="leading-tight">
          <p className="font-display text-lg font-semibold text-heading">Caterly</p>
          <p className="text-xs text-muted-foreground">
            {nav === ADMIN_NAV
              ? "Admin dashboard"
              : nav === MANAGER_NAV
                ? "Manager dashboard"
                : "Customer dashboard"}
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3" aria-label="Dashboard">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                active
                  ? "bg-brand/10 font-medium text-brand"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <Icon className="size-4 shrink-0" aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-sidebar-border p-3">
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 text-muted-foreground hover:text-foreground"
          onClick={handleSignOut}
        >
          <LogOut className="size-4" aria-hidden />
          Sign out
        </Button>
      </div>
    </div>
  );
}

/** Skeleton shown while the session is being resolved.
 *  Also used as the <Suspense> fallback in the dashboard layout
 *  (the shell reads usePathname, which is request-time data). */
export function DashboardShellSkeleton() {
  return (
    <div className="flex w-full" role="status" aria-label="Loading dashboard">
      <aside className="hidden w-60 shrink-0 space-y-3 border-r border-border p-4 md:block">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
      </aside>
      <div className="flex-1 space-y-4 p-4 sm:p-6">
        <Skeleton className="h-8 w-56" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
      <span className="sr-only">Loading dashboard</span>
    </div>
  );
}

export default function DashboardShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, isPending } = authClient.useSession();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Role comes from the session (BetterAuth); null while resolving.
  const user = session?.user as { role?: string } | undefined;
  const role = isPending ? null : (user?.role ?? "customer");
  const isAdmin = role === "admin";
  const isStaff = role === "manager" || role === "admin";

  const inAdminArea = pathname.startsWith("/dashboard/admin");
  const inManagerArea = pathname.startsWith("/dashboard/manager");
  const inCustomerArea = pathname.startsWith("/dashboard/customer");

  // Keep each role inside its own dashboard area (client-side redirect).
  useEffect(() => {
    if (isPending || !session) return;
    if (isAdmin && inCustomerArea) {
      router.replace("/dashboard/admin");
    } else if (role === "manager" && (inAdminArea || inCustomerArea)) {
      router.replace("/dashboard/manager");
    } else if (!isStaff && (inManagerArea || inAdminArea)) {
      router.replace("/dashboard/customer");
    }
  }, [isPending, session, role, isAdmin, isStaff, inAdminArea, inManagerArea, inCustomerArea, router]);

  // Logged-out -> /login (existing behaviour, unchanged).
  useEffect(() => {
    if (!isPending && !session) {
      router.replace(`/login?from=${encodeURIComponent(pathname)}`);
    }
  }, [isPending, session, pathname, router]);

  const nav: readonly NavItem[] = isPending
    ? []
    : inAdminArea && isAdmin
      ? ADMIN_NAV
      : inCustomerArea
        ? CUSTOMER_NAV
        : isStaff
          ? MANAGER_NAV
          : CUSTOMER_NAV;
  const areaTitle = isPending
    ? "Dashboard"
    : nav === ADMIN_NAV
      ? "Admin dashboard"
      : nav === MANAGER_NAV
        ? "Manager dashboard"
        : "Customer dashboard";

  // Always render {children}: the session resolves after the first paint,
  // and omitting children here would drop the page from the prerender
  // tree (instant-navigation validation). Each page shows its own
  // loading skeleton until data arrives; the redirect effect above
  // handles an expired/invalid session.
  return (
    <div className="flex w-full">
      {/* Desktop sidebar - sticky below the h-16 site navbar */}
      <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-60 shrink-0 flex-col border-r border-border bg-sidebar md:flex">
        {isPending ? (
          <div className="space-y-3 p-4">
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
        ) : (
          <SidebarNav pathname={pathname} nav={nav} />
        )}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <div className="sticky top-16 z-30 flex items-center gap-3 border-b border-border bg-background/85 px-4 py-3 backdrop-blur-md md:hidden">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Open dashboard menu"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="size-5" aria-hidden />
          </Button>
          <span className="font-medium text-heading">{areaTitle}</span>
        </div>

        <div className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</div>
      </div>

      {/* Mobile drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Dashboard menu</SheetTitle>
            <SheetDescription>Navigate your dashboard</SheetDescription>
          </SheetHeader>
          {isPending ? (
            <div className="space-y-3 p-4">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          ) : (
            <SidebarNav
              pathname={pathname}
              nav={nav}
              onNavigate={() => setMobileOpen(false)}
            />
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
