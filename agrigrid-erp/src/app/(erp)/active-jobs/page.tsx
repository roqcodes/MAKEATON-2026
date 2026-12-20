import { redirect } from "next/navigation";

/** Active jobs merged into work orders (in-progress filter lives there). */
export default function ActiveJobsPage() {
  redirect("/work-orders");
}