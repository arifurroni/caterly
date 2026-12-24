import type { Metadata } from "next";
import ManagerBookings from "@/components/dashboard/manager/manager-bookings";

export const metadata: Metadata = {
  title: "Booking Requests",
  description: "Accept or reject customer booking requests.",
};

/** Booking requests for the manager's own packages. */
export default function ManagerBookingsPage() {
  return <ManagerBookings />;
}
