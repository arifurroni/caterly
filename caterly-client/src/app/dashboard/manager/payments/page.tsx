import type { Metadata } from "next";
import ManagerPayments from "@/components/dashboard/manager/manager-payments";

export const metadata: Metadata = {
  title: "Payments",
  description: "Completed events awaiting payment and your payment history.",
};

/** Payment history + revenue (read-only for managers). */
export default function ManagerPaymentsPage() {
  return <ManagerPayments />;
}
