import type { Metadata } from "next";
import { Suspense } from "react";
import DashboardShell, {
  DashboardShellSkeleton,
} from "@/components/dashboard/dashboard-shell";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  description:
    "Platform statistics, user authorization, packages, categories, bookings and transactions for Caterly admins.",
};

/**
 * Admin dashboard layout: session guard + role-aware sidebar.
 *
 * Route protection layers:
 *   1. src/proxy.ts    - redirects cookie-less requests to /login
 *   2. DashboardShell  - redirects expired sessions, and keeps
 *                        customers/managers out of /dashboard/admin
 *   3. API             - Express requireRole("admin") on every route
 *
 * The shell reads usePathname (request-time URL data), so with Cache
 * Components enabled it sits behind <Suspense>.
 */
export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<DashboardShellSkeleton />}>
      <DashboardShell>{children}</DashboardShell>
    </Suspense>
  );
}
