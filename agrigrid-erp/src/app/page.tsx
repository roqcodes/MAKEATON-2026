import { redirect } from "next/navigation";

import { homeForRole } from "@/lib/auth/rbac";
import { getStaffSession } from "@/lib/auth/session";

export default async function HomePage() {
  const session = await getStaffSession();
  redirect(session ? homeForRole(session.role) : "/overview");
}