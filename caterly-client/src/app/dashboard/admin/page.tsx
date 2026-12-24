import type { Metadata } from "next";
import AdminOverview from "@/components/dashboard/admin/admin-overview";

export const metadata: Metadata = {
  title: "Platform Overview",
  description: "Live statistics across every user, package, booking and payment.",
};

/** Admin dashboard home: platform-wide statistics + latest bookings. */
export default function AdminDashboardPage() {
  return <AdminOverview />;
}
