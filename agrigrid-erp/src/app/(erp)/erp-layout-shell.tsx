"use client";

import { ErpShell } from "@/components/layout/erp-shell";
import { FinanceProvider } from "@/features/finance/finance-store";
import { HrProvider } from "@/features/hr/hr-store";
import { OperationsProvider } from "@/features/operations/operations-store";
import { OrchestrationProvider } from "@/features/orchestration/orchestration-store";
import { WorkspaceProvider } from "@/features/workspace/workspace-context";
import type { WorkspaceSnapshot } from "@/lib/server/workspace-load";

export function ErpLayoutShell({
  snapshot,
  children,
}: {
  snapshot: WorkspaceSnapshot;
  children: React.ReactNode;
}) {
  return (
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
  );
}
