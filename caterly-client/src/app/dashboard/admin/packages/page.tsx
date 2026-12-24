import type { Metadata } from "next";
import AdminPackages from "@/components/dashboard/admin/admin-packages";

export const metadata: Metadata = {
  title: "Packages",
  description:
    "Manage every catering package on the platform, including drafts from all managers.",
};

/** Platform-wide package management (search, filters, edit, delete). */
export default function AdminPackagesPage() {
  return <AdminPackages />;
}
