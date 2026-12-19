"use client";

import * as React from "react";
import Link from "next/link";

import { PageHeader } from "@/components/erp/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
          <Button variant="outline" render={<Link href="/finance/operators" />}>
            Operator payouts
          </Button>
        }
      />

      <div className="flex-1 space-y-6 p-4 md:p-6">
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
            <div className="grid gap-4 sm:grid-cols-3">
              {utilization.map((u) => (
                <Card key={u.category} className="border-border/80 shadow-sm">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium capitalize text-muted-foreground">
                      {u.category}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="tabular-nums text-2xl font-semibold">{u.utilizationPct}%</div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full bg-primary transition-all"
                        style={{ width: `${u.utilizationPct}%` }}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {u.activeUnits} of {u.totalUnits} units allocated / in service
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
