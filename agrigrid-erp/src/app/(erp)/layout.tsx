import type { ReactNode } from "react";

import { loadWorkspace } from "@/lib/server/workspace-load";

import { ErpLayoutShell } from "./erp-layout-shell";

export default async function ErpLayout({ children }: { children: ReactNode }) {
  const snapshot = await loadWorkspace();
  return <ErpLayoutShell snapshot={snapshot}>{children}</ErpLayoutShell>;
}
