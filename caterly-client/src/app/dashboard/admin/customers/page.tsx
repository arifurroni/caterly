import type { Metadata } from "next";
import AdminUsersView from "@/components/dashboard/admin/admin-users";

export const metadata: Metadata = {
  title: "Customers",
  description:
    "View every customer, change roles securely and manage account activation.",
};

/** Customer management (shared view with role=customer). */
export default function AdminCustomersPage() {
  return <AdminUsersView role="customer" />;
}
