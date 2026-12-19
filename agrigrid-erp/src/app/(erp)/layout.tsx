import { ErpShell } from "@/components/layout/erp-shell";
import { FinanceProvider } from "@/features/finance/finance-store";
import { OperationsProvider } from "@/features/operations/operations-store";
import { OrchestrationProvider } from "@/features/orchestration/orchestration-store";

export default function ErpLayout({ children }: { children: React.ReactNode }) {
  return (
    <ErpShell>
      <OrchestrationProvider>
        <OperationsProvider>
          <FinanceProvider>{children}</FinanceProvider>
        </OperationsProvider>
      </OrchestrationProvider>
    </ErpShell>
  );
}
