import type { Metadata } from "next";
import BookingsView from "@/components/dashboard/bookings-view";

export const metadata: Metadata = {
  title: "My Bookings",
  description: "View and manage your Caterly bookings and payments.",
};

/** My bookings table + payment history tabs. */
export default function BookingsPage() {
  return <BookingsView />;
}
