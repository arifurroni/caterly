import type { Metadata } from "next";
import { Suspense } from "react";
import DashboardShell, {
  DashboardShellSkeleton,
} from "@/components/dashboard/dashboard-shell";

export const metadata: Metadata = {
  title: "Customer Dashboard",
  description: "Manage your Caterly bookings, payments and profile.",
};

/**
 * Customer dashboard layout: session guard + responsive sidebar.
 *
 * Route protection layers:
 *   1. src/proxy.ts   - redirects cookie-less requests to /login
 *   2. DashboardShell - redirects expired/invalid sessions client-side
 *   3. API            - Express requireAuth scopes data to the JWT owner
 *
 * The shell reads usePathname (request-time URL data), so with Cache
 * Components enabled it sits behind <Suspense>: the skeleton paints as
 * the static shell and the real shell streams in per request.
 */
export default function CustomerDashboardLayout({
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
