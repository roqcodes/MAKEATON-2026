import fs from "fs";
import path from "path";

const nav = [
  ["/control-tower", "Control tower", "Management visibility and seasonal KPIs", "06_CONTROL_TOWER", "analytics"],
  ["/customers", "Farmers & customers", "Unified farmer and commercial customer registry", "01_CUSTOMERS_AND_DEMAND", "customers"],
  ["/fields", "Fields", "Canonical acre fields with bigha conversion context", "01_CUSTOMERS_AND_DEMAND", "customers"],
  ["/villages", "Villages & groups", "Villages, sarpanch groups and pricing agreements", "01_CUSTOMERS_AND_DEMAND", "customers"],
  ["/enquiries", "Enquiries", "Calls, WhatsApp and missed-call intake", "01_CUSTOMERS_AND_DEMAND", "customers"],
  ["/bookings", "Bookings", "Service bookings and confirmation workflow", "02_RESOURCE_ORCHESTRATION", "bookings"],
  ["/schedule", "Schedule & dispatch", "Conflict-free allocation and travel-aware calendar", "02_RESOURCE_ORCHESTRATION", "scheduling"],
  ["/work-orders", "Work orders", "Field execution work orders", "03_FIELD_OPERATIONS", "operations"],
  ["/operators", "Operators", "Operator roster, availability and assignments", "02_RESOURCE_ORCHESTRATION", "scheduling"],
  ["/active-jobs", "Active jobs", "In-progress field operations", "03_FIELD_OPERATIONS", "operations"],
  ["/fleet/machinery", "Machinery & implements", "Tractors, harvesters, implements and compatibility", "04_FLEET_AND_ASSETS", "fleet"],
  ["/fleet/tools", "Small tools", "Sprayers, pumps and rental inventory", "04_FLEET_AND_ASSETS", "fleet"],
  ["/fleet/tool-rentals", "Tool rentals", "Checkout, return and deposit handling", "04_FLEET_AND_ASSETS", "fleet"],
  ["/fleet/maintenance", "Maintenance", "Engine-hour maintenance schedules", "04_FLEET_AND_ASSETS", "maintenance"],
  ["/fleet/breakdowns", "Breakdowns", "Incident reporting and mechanic alerts", "04_FLEET_AND_ASSETS", "maintenance"],
  ["/fleet/spare-parts", "Spare parts", "Parts stock and movements", "04_FLEET_AND_ASSETS", "maintenance"],
  ["/finance/invoices", "Invoices", "GST-aware invoice generation (farm hire zero-rated)", "05_FINANCIAL_MANAGEMENT", "finance"],
  ["/finance/payments", "Payments & receivables", "Cash, UPI, partial and post-harvest payments", "05_FINANCIAL_MANAGEMENT", "finance"],
  ["/finance/deposits", "Deposits & refunds", "Tool deposits, damage deductions", "05_FINANCIAL_MANAGEMENT", "finance"],
  ["/finance/expenses", "Expenses & fuel", "Diesel and operational expenses by machine/job", "05_FINANCIAL_MANAGEMENT", "finance"],
  ["/finance/operators", "Operator compensation", "Work hours and payouts", "05_FINANCIAL_MANAGEMENT", "finance"],
  ["/finance/financing", "Financing & subsidies", "EMI obligations and subsidy claims", "05_FINANCIAL_MANAGEMENT", "finance"],
  ["/analytics", "Operational analytics", "Utilization, profitability and village dues", "06_CONTROL_TOWER", "analytics"],
  ["/admin/users", "Users & permissions", "Organization memberships and roles", "07_INTEGRATION_AND_QA", "admin"],
  ["/admin/services", "Service catalogue", "Tractor+rotavator, seed drill, combine, tools", "01_CUSTOMERS_AND_DEMAND", "customers"],
  ["/admin/pricing", "Pricing", "Hourly, per-acre and daily rate cards", "05_FINANCIAL_MANAGEMENT", "finance"],
  ["/admin/settings", "Organization settings", "Timezone, bigha factor, tax treatment", "07_INTEGRATION_AND_QA", "admin"],
];

for (const [href, title, description, phase, domain] of nav) {
  const file = path.join("src/app/(erp)", href, "page.tsx");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const content = `import { ModulePlaceholder } from "@/components/erp/module-placeholder";

export default function Page() {
  return (
    <ModulePlaceholder
      title="${title}"
      description="${description}"
      phase="${phase}"
      domain="${domain}"
    />
  );
}
`;
  fs.writeFileSync(file, content);
}

console.log(`Created ${nav.length} placeholder routes`);