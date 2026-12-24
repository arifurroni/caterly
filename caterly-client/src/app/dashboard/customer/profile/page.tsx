import type { Metadata } from "next";
import ProfileView from "@/components/dashboard/profile-view";

export const metadata: Metadata = {
  title: "Profile",
  description: "Manage your Caterly account details and password.",
};

/** Profile management (BetterAuth updateUser / changePassword). */
export default function ProfilePage() {
  return <ProfileView />;
}
