import type { ReactNode } from "react";
import { redirect } from "next/navigation";

import { OpsShell } from "@/components/ops/ops-shell";
import { canAccessPath, homeForRole } from "@/lib/auth/rbac";
import { getStaffSession } from "@/lib/auth/session";

export default async function OpsLayout({ children }: { children: ReactNode }) {
  const session = await getStaffSession();
  if (session && !canAccessPath(session.role, "/ops")) {
    redirect(homeForRole(session.role));
  }
  return <OpsShell session={session}>{children}</OpsShell>;
}
