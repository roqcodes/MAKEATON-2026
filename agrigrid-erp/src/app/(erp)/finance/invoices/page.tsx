import { ModulePlaceholder } from "@/components/erp/module-placeholder";

export default function Page() {
  return (
    <ModulePlaceholder
      title="Invoices"
      description="GST-aware invoice generation (farm hire zero-rated)"
      phase="05_FINANCIAL_MANAGEMENT"
      domain="finance"
    />
  );
}
