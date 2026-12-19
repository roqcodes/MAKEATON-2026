"use client";

import { Fuel, Pause, Phone } from "lucide-react";

import { EmptyState } from "@/components/erp/empty-state";
import { PageHeader } from "@/components/erp/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useOperations } from "@/features/operations/operations-store";

export default function ActiveJobsPage() {
  const { state, pauseWorkOrder, recordFuel } = useOperations();
  const active = state.workOrders.filter((w) => w.status === "in_progress");

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Active jobs"
        description="Live field board for in-progress work orders with quick call, fuel log, and pause actions."
        crumbs={[
          { label: "Operations", href: "/overview" },
          { label: "Active jobs" },
        ]}
      />

      <div className="flex-1 p-4 md:p-6">
        {active.length === 0 ? (
          <EmptyState
            title="No active jobs right now"
            description="Off-season or between dispatch windows. Start a scheduled work order from /work-orders."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {active.map((wo) => (
              <Card key={wo.id} className="border-border/80 shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center justify-between text-base">
                    <span className="font-mono text-sm">{wo.workOrderNo}</span>
                    <Badge variant="outline" className="border-primary/30 bg-primary/10 text-primary">
                      In progress
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  <div>
                    <div className="text-sm font-semibold text-foreground">{wo.customerName}</div>
                    <div className="text-muted-foreground">
                      {wo.villageName} · {wo.fieldLabel} ({wo.bookedAcres} ac)
                    </div>
                  </div>
                  <div className="rounded-md bg-muted/40 p-2">
                    <div>
                      <strong>{wo.serviceName}</strong> — {wo.machineName}
                    </div>
                    <div className="text-muted-foreground">
                      Operator: {wo.operatorName} · Start meter: {wo.meterStart ?? "—"} h
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="outline"
                      nativeButton={false}
                      render={<a href={`tel:${wo.customerPhone}`} />}
                    >
                      <Phone className="mr-1 size-3.5" />
                      Call
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => recordFuel({ workOrderId: wo.id, liters: 15, ratePerLiterInr: 95 })}
                    >
                      <Fuel className="mr-1 size-3.5" />
                      +15 L fuel
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => pauseWorkOrder(wo.id, "rain")}
                    >
                      <Pause className="mr-1 size-3.5" />
                      Pause
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
