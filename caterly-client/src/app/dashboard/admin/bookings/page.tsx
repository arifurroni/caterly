import type { Metadata } from "next";
import AdminBookings from "@/components/dashboard/admin/admin-bookings";

export const metadata: Metadata = {
  title: "Bookings",
  description:
    "View and filter every booking on the platform by status or free-text search.",
};

/** Platform-wide bookings view with status filter + search. */
export default function AdminBookingsPage() {
  return <AdminBookings />;
}
