import type { Metadata } from "next";
import AdminUsersView from "@/components/dashboard/admin/admin-users";

export const metadata: Metadata = {
  title: "Managers",
  description:
    "View and authorize catering managers, change roles and activate or deactivate accounts.",
};

/** Manager authorization + role/status management. */
export default function AdminManagersPage() {
  return <AdminUsersView role="manager" />;
}
