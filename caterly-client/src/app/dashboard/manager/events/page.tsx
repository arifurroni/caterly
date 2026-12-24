import type { Metadata } from "next";
import ManagerEvents from "@/components/dashboard/manager/manager-events";

export const metadata: Metadata = {
  title: "Events",
  description:
    "Move confirmed events through Preparation, In Progress and Completed.",
};

/** Event workflow: Confirmed -> Preparation -> In Progress -> Completed. */
export default function ManagerEventsPage() {
  return <ManagerEvents />;
}
