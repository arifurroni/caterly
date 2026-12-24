import type { Metadata } from "next";
import AdminCategories from "@/components/dashboard/admin/admin-categories";

export const metadata: Metadata = {
  title: "Categories",
  description:
    "Create, edit and delete the catering categories used across the package catalogue.",
};

/** Category CRUD with in-use (409) delete guard. */
export default function AdminCategoriesPage() {
  return <AdminCategories />;
}
