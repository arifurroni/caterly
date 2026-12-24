import type { Metadata } from "next";
import ManagerPackages from "@/components/dashboard/manager/manager-packages";

export const metadata: Metadata = {
  title: "Packages",
  description: "Create and manage your catering packages and menu items.",
};

/** Package CRUD + embedded menu items. */
export default function ManagerPackagesPage() {
  return <ManagerPackages />;
}
