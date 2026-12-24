import { redirect } from "next/navigation";

/**
 * The navbar links to /dashboard - send everyone to the customer
 * dashboard (manager/admin dashboards can be added later).
 *
 * This route only redirects - there is no segment to prerender, so it
 * opts out of instant-navigation validation (redirect() would otherwise
 * be reported as "an error prevented the target segment from rendering").
 */
export const instant = false;

export default function DashboardIndexPage() {
  redirect("/dashboard/customer");
}
