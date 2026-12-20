import type { ReactNode } from "react";
import { redirect } from "next/navigation";

import { homeForRole, usesOperatorApp } from "@/lib/auth/rbac";
import { getStaffSession } from "@/lib/auth/session";
import { loadWorkspace } from "@/lib/server/workspace-load";

import { ErpLayoutShell } from "./erp-layout-shell";

export default async function ErpLayout({ children }: { children: ReactNode }) {
  const session = await getStaffSession();
  if (session && usesOperatorApp(session.role)) {
    redirect(homeForRole(session.role));
  }
  const snapshot = await loadWorkspace();
  return (
    <ErpLayoutShell session={session} snapshot={snapshot}>
      {children}
    </ErpLayoutShell>
  );
}
