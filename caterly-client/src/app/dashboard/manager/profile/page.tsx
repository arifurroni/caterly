import type { Metadata } from "next";
import ManagerProfile from "@/components/dashboard/manager/manager-profile";

export const metadata: Metadata = {
  title: "Profile",
  description: "Update your manager account and business profile.",
};

/** Manager + business profile. */
export default function ManagerProfilePage() {
  return <ManagerProfile />;
}
