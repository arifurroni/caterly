import type { Metadata } from "next";
import ManagerOverview from "@/components/dashboard/manager/manager-overview";

export const metadata: Metadata = {
  title: "Dashboard Overview",
  description: "Statistics and revenue for your catering business.",
};

/** Manager dashboard home: statistics + revenue overview. */
export default function ManagerDashboardPage() {
  return <ManagerOverview />;
}
