import { redirect } from "next/navigation";

/** Operators roster merged into People → Operators tab. */
export default function OperatorsRedirectPage() {
  redirect("/admin/people?tab=operators");
}