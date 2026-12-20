"use client";

import { ErpShell } from "@/components/layout/erp-shell";
import { PathGuard } from "@/components/layout/path-guard";
import { FinanceProvider } from "@/features/finance/finance-store";
import { HrProvider } from "@/features/hr/hr-store";
import { OperationsProvider } from "@/features/operations/operations-store";
import { OrchestrationProvider } from "@/features/orchestration/orchestration-store";
import { SessionProvider } from "@/features/session/session-context";
import { WorkspaceProvider } from "@/features/workspace/workspace-context";
import type { StaffSession } from "@/lib/auth/session";
import type { WorkspaceSnapshot } from "@/lib/server/workspace-load";

export function ErpLayoutShell({
  session,
  snapshot,
  children,
}: {
  session: StaffSession | null;
  snapshot: WorkspaceSnapshot;
  children: React.ReactNode;
}) {
  return (
    <SessionProvider session={session}>
      <PathGuard>
        <ErpShell>
          <WorkspaceProvider snapshot={snapshot}>
            <OrchestrationProvider>
              <OperationsProvider>
                <FinanceProvider>
                  <HrProvider>{children}</HrProvider>
                </FinanceProvider>
              </OperationsProvider>
            </OrchestrationProvider>
          </WorkspaceProvider>
        </ErpShell>
      </PathGuard>
    </SessionProvider>
  );
}
