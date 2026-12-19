"use client";

import { ErpShell } from "@/components/layout/erp-shell";
import { FinanceProvider } from "@/features/finance/finance-store";
import { HrProvider } from "@/features/hr/hr-store";
import { OperationsProvider } from "@/features/operations/operations-store";
import { OrchestrationProvider } from "@/features/orchestration/orchestration-store";

export function ErpLayoutShell({ children }: { children: React.ReactNode }) {
  return (
    <ErpShell>
      <OrchestrationProvider>
        <OperationsProvider>
          <FinanceProvider>
            <HrProvider>{children}</HrProvider>
          </FinanceProvider>
        </OperationsProvider>
      </OrchestrationProvider>
    </ErpShell>
  );
}