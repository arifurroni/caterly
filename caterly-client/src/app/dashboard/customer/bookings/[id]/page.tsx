import type { Metadata } from "next";
import BookingDetailView from "@/components/dashboard/booking-detail-view";

export const metadata: Metadata = {
  title: "Booking Details",
  description: "Track progress and manage a Caterly booking.",
};

/** Single booking: details, progress tracker and cancel action. */
export default async function BookingDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <BookingDetailView id={id} />;
}
