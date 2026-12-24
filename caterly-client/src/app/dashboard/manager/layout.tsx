import type { Metadata } from "next";
import { Suspense } from "react";
import DashboardShell, {
  DashboardShellSkeleton,
} from "@/components/dashboard/dashboard-shell";

export const metadata: Metadata = {
  title: "Manager Dashboard",
  description:
    "Manage your Caterly packages, booking requests, events and payments.",
};

/**
 * Manager dashboard layout: session guard + role-aware sidebar.
 *
 * Route protection layers:
 *   1. src/proxy.ts   - redirects cookie-less requests to /login
 *   2. DashboardShell - redirects expired sessions, and keeps
 *                       customers out of /dashboard/manager
 *   3. API            - Express requireRole + per-manager scoping
 *
 * The shell reads usePathname (request-time URL data), so with Cache
 * Components enabled it sits behind <Suspense>.
 */
export default function ManagerDashboardLayout({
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
