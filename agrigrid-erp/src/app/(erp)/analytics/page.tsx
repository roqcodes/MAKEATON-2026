"use client";

import * as React from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Combine, Cog, Tractor } from "lucide-react";

import { PageHeader } from "@/components/erp/page-header";
import { Stat, StatStrip } from "@/components/erp/stat";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  MachinePnlTable,
  VillageReceivablesTable,
} from "@/features/analytics/components/analytics-tables";
import { useFinance } from "@/features/finance/finance-store";
import { useOrchestration } from "@/features/orchestration/orchestration-store";
import {
  getFleetUtilization,
  getMachinePnl,
  getVillageReceivables,
} from "@/lib/services/analytics-service";

function utilizationIcon(category: string): LucideIcon {
  const key = category.toLowerCase();
  if (key.includes("tractor")) return Tractor;
  if (key.includes("harvest") || key.includes("combine")) return Combine;
  return Cog;
}

export default function AnalyticsPage() {
  const { state: finance } = useFinance();
  const { state: orchestration } = useOrchestration();

  const pnl = React.useMemo(
    () => getMachinePnl(finance, orchestration),
    [finance, orchestration],
  );
  const receivables = React.useMemo(() => getVillageReceivables(finance), [finance]);
  const utilization = React.useMemo(
    () => getFleetUtilization(orchestration),
    [orchestration],
  );

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Operational analytics"
        description="Read-only machine profitability (revenue − fuel − maintenance − EMI slice), village receivables aging, and utilization by category."
        crumbs={[
          { label: "Intelligence" },
          { label: "Operational analytics" },
        ]}
        actions={
          <Button variant="outline" nativeButton={false} render={<Link href="/finance/operators" />}>
            Operator payouts
          </Button>
        }
      />

      <div className="erp-page-body space-y-6">
        <Tabs defaultValue="pnl" className="space-y-4">
          <TabsList>
            <TabsTrigger value="pnl">Machine profitability ({pnl.length})</TabsTrigger>
            <TabsTrigger value="receivables">Village receivables ({receivables.length})</TabsTrigger>
            <TabsTrigger value="utilization">Utilization by category</TabsTrigger>
          </TabsList>

          <TabsContent value="pnl" className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Formula: <code>net_margin = revenue − fuel_cost − maintenance_opex − emi_slice</code>.
              Machines with EMI obligations and no billed revenue yet display a negative margin clearly.
            </p>
            <MachinePnlTable rows={pnl} />
          </TabsContent>

          <TabsContent value="receivables">
            <VillageReceivablesTable rows={receivables} />
          </TabsContent>

          <TabsContent value="utilization">
            <StatStrip className="flex-col sm:flex-row sm:flex-wrap">
              {utilization.map((u) => {
                const Icon = utilizationIcon(u.category);
                return (
                  <div key={u.category} className="min-w-[200px] flex-1 space-y-2">
                    <Stat
                      compact
                      icon={Icon}
                      tone="success"
                      label={u.category}
                      value={`${u.utilizationPct}%`}
                    />
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted px-1">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${u.utilizationPct}%` }}
                      />
                    </div>
                    <p className="px-1 text-xs text-muted-foreground">
                      {u.activeUnits} of {u.totalUnits} units allocated / in service
                    </p>
                  </div>
                );
              })}
            </StatStrip>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
