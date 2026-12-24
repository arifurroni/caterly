import type { Metadata } from "next";
import AdminTransactions from "@/components/dashboard/admin/admin-transactions";

export const metadata: Metadata = {
  title: "Transactions",
  description:
    "Monitor all payments across the platform with totals, filters and search.",
};

/** Platform-wide transaction monitoring. */
export default function AdminTransactionsPage() {
  return <AdminTransactions />;
}
