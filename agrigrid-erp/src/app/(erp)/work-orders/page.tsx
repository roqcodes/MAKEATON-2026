"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Fuel,
  Gauge,
  Pause,
  Play,
  ShieldCheck,
  Wheat,
} from "lucide-react";

import { MetricCard } from "@/components/erp/metric-card";
import { PageHeader } from "@/components/erp/page-header";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useOperations } from "@/features/operations/operations-store";
import { formatInr } from "@/lib/domain/fleet";
import {
  isWorkOrderBillingReady,
  type WorkOrder,
  type WorkOrderStatus,
} from "@/lib/domain/operations";

const woStyles: Record<WorkOrderStatus, string> = {
  draft: "bg-muted text-muted-foreground",
  scheduled: "bg-info/15 text-info border-info/30",
  in_progress: "bg-primary/10 text-primary border-primary/20",
  paused: "bg-warning/15 text-warning-foreground border-warning/30",
  disputed: "bg-destructive/10 text-destructive border-destructive/30",
  completed: "bg-success/15 text-success border-success/30",
  cancelled: "bg-muted text-muted-foreground",
};

export default function WorkOrdersPage() {
  const {
    state,
    startWorkOrder,
    pauseWorkOrder,
    recordMeterReading,
    recordFuel,
    recordFarmerConfirmation,
    resolveDispute,
    completeWorkOrder,
    markFollowUpBooked,
  } = useOperations();

  const [selected, setSelected] = React.useState<WorkOrder | null>(null);
  const [meterVal, setMeterVal] = React.useState("4200");
  const [meterType, setMeterType] = React.useState<"start" | "end">("end");
  const [fuelLiters, setFuelLiters] = React.useState("20");
  const [confirmMethod, setConfirmMethod] = React.useState<"otp" | "signature" | "manual">("otp");
  const [resolvedAcres, setResolvedAcres] = React.useState("5.6");

  const activeWo = selected
    ? state.workOrders.find((w) => w.id === selected.id) ?? selected
    : null;

  const totalFuelLiters = state.fuelEntries.reduce((sum, f) => sum + f.liters, 0);
  const disputedCount = state.workOrders.filter((w) => w.measurement?.isDisputed).length;

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Work orders"
        description="Field execution lifecycle with start/end meter readings, disputed acreage resolution, diesel tracking, farmer confirmation, and straw reaper follow-ups."
        crumbs={[
          { label: "Operations", href: "/overview" },
          { label: "Work orders" },
        ]}
      />

      <div className="flex-1 space-y-6 p-4 md:p-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            label="Work orders"
            value={String(state.workOrders.length)}
            hint="Kharif 2026"
          />
          <MetricCard
            label="Disputed acreage"
            value={String(disputedCount)}
            hint="Blocks billing until resolved"
          />
          <MetricCard
            label="Diesel logged"
            value={`${totalFuelLiters} L`}
            hint="Linked to machine + WO"
          />
          <MetricCard
            label="Reaper follow-ups"
            value={String(state.followUps.filter((f) => f.status === "suggested").length)}
            hint="Suggested after combine jobs"
          />
        </div>

        <Tabs defaultValue="orders" className="space-y-4">
          <TabsList>
            <TabsTrigger value="orders">Work orders ({state.workOrders.length})</TabsTrigger>
            <TabsTrigger value="fuel">Diesel log ({state.fuelEntries.length})</TabsTrigger>
            <TabsTrigger value="followups">
              Straw reaper follow-ups ({state.followUps.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="orders">
            <div className="overflow-x-auto rounded-lg border bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>WO #</TableHead>
                    <TableHead>Customer / Village</TableHead>
                    <TableHead>Service / Machine</TableHead>
                    <TableHead>Operator</TableHead>
                    <TableHead className="text-right">Meter (S → E)</TableHead>
                    <TableHead>Billing gate</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.workOrders.map((wo) => {
                    const billingReady = isWorkOrderBillingReady(wo);
                    return (
                      <TableRow key={wo.id}>
                        <TableCell className="font-mono text-xs font-semibold">
                          <div>{wo.workOrderNo}</div>
                          <div className="text-[10px] font-normal text-muted-foreground">
                            {wo.bookingNo}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{wo.customerName}</div>
                          <div className="text-xs text-muted-foreground">
                            {wo.villageName} · {wo.bookedAcres} ac
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">{wo.serviceName}</div>
                          <div className="text-xs text-muted-foreground">{wo.machineName}</div>
                        </TableCell>
                        <TableCell className="text-sm">{wo.operatorName}</TableCell>
                        <TableCell className="tabular-nums text-right text-xs">
                          {wo.meterStart ?? "—"} → {wo.meterEnd ?? "—"} h
                        </TableCell>
                        <TableCell>
                          {billingReady ? (
                            <Badge variant="outline" className="border-success/30 bg-success/15 text-success">
                              Ready to bill
                            </Badge>
                          ) : wo.measurement?.isDisputed ? (
                            <Badge variant="outline" className="border-destructive/30 bg-destructive/10 text-destructive">
                              Dispute block
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">Pending</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`capitalize ${woStyles[wo.status]}`}>
                            {wo.status.replace("_", " ")}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button size="sm" variant="outline" onClick={() => setSelected(wo)}>
                            Manage
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          <TabsContent value="fuel">
            <div className="overflow-x-auto rounded-lg border bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Machine</TableHead>
                    <TableHead className="text-right">Liters</TableHead>
                    <TableHead className="text-right">Rate/L</TableHead>
                    <TableHead className="text-right">Cost</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {state.fuelEntries.map((f) => (
                    <TableRow key={f.id}>
                      <TableCell className="font-medium">{f.machineName}</TableCell>
                      <TableCell className="tabular-nums text-right">{f.liters} L</TableCell>
                      <TableCell className="tabular-nums text-right">
                        {formatInr(f.ratePerLiterInr)}
                      </TableCell>
                      <TableCell className="tabular-nums text-right font-semibold">
                        {formatInr(f.costInr)}
                      </TableCell>
                      <TableCell className="tabular-nums text-xs text-muted-foreground">
                        {new Date(f.filledAt).toLocaleDateString("en-IN")}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          <TabsContent value="followups">
            <div className="grid gap-4 sm:grid-cols-2">
              {state.followUps.map((fu) => (
                <Card key={fu.id} className="border-border/80 shadow-sm">
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center justify-between text-base">
                      <span className="flex items-center gap-2">
                        <Wheat className="size-4 text-primary" />
                        Straw Reaper Follow-up
                      </span>
                      <Badge variant="outline" className="capitalize">
                        {fu.status}
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs text-muted-foreground">
                    <p>
                      From <strong className="text-foreground">{fu.sourceWorkOrderNo}</strong> ·{" "}
                      {fu.customerName} ({fu.villageName}, {fu.fieldLabel} — {fu.areaAcres} ac)
                    </p>
                    {fu.status === "suggested" ? (
                      <Button size="sm" onClick={() => markFollowUpBooked(fu.id)}>
                        Spawn booking (Phase 02)
                      </Button>
                    ) : null}
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Work Order Detail Dialog */}
      <Dialog open={!!activeWo} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
          {activeWo ? (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {activeWo.workOrderNo} · {activeWo.serviceName}
                  <Badge variant="outline" className={`capitalize ${woStyles[activeWo.status]}`}>
                    {activeWo.status.replace("_", " ")}
                  </Badge>
                </DialogTitle>
                <DialogDescription>
                  {activeWo.customerName} ({activeWo.villageName} · {activeWo.fieldLabel}) ·{" "}
                  {activeWo.machineName} · {activeWo.operatorName}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-2">
                {activeWo.measurement?.isDisputed ? (
                  <Alert variant="destructive">
                    <AlertTriangle className="size-4" />
                    <AlertTitle className="text-sm">Disputed acreage — billing blocked</AlertTitle>
                    <AlertDescription className="space-y-2 text-xs">
                      <p>
                        Measured {activeWo.measurement.areaAcres} ac vs farmer claimed{" "}
                        {activeWo.measurement.farmerClaimedAcres ?? "?"} ac (idle:{" "}
                        {activeWo.measurement.idleMinutes} min). {activeWo.measurement.notes}
                      </p>
                      <div className="flex items-center gap-2 pt-1">
                        <Input
                          type="number"
                          step="0.1"
                          value={resolvedAcres}
                          onChange={(e) => setResolvedAcres(e.target.value)}
                          className="h-8 w-28 bg-background"
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => resolveDispute(activeWo.id, Number(resolvedAcres))}
                        >
                          Resolve dispute
                        </Button>
                      </div>
                    </AlertDescription>
                  </Alert>
                ) : null}

                {/* Quick Lifecycle Controls */}
                <div className="flex flex-wrap gap-2">
                  {activeWo.status === "scheduled" ? (
                    <Button
                      size="sm"
                      onClick={() => startWorkOrder(activeWo.id, Number(meterVal) || 3980)}
                    >
                      <Play className="mr-1.5 size-3.5" />
                      Start WO
                    </Button>
                  ) : null}
                  {activeWo.status === "in_progress" ? (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => pauseWorkOrder(activeWo.id, "rain")}
                      >
                        <Pause className="mr-1.5 size-3.5" />
                        Pause (rain)
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => pauseWorkOrder(activeWo.id, "breakdown")}
                      >
                        <Pause className="mr-1.5 size-3.5" />
                        Pause (breakdown)
                      </Button>
                      <Button size="sm" onClick={() => completeWorkOrder(activeWo.id)}>
                        <CheckCircle2 className="mr-1.5 size-3.5" />
                        Complete WO
                      </Button>
                    </>
                  ) : null}
                  {isWorkOrderBillingReady(activeWo) ? (
                    <Button size="sm" variant="outline" render={<Link href="/finance/invoices" />}>
                      Create invoice (Phase 05)
                    </Button>
                  ) : null}
                </div>

                {/* Meter Reading + Fuel + Confirmation */}
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-2 rounded-md border p-3">
                    <Label className="flex items-center gap-1 text-xs">
                      <Gauge className="size-3.5" /> Meter reading
                    </Label>
                    <Select value={meterType} onValueChange={(v) => v && setMeterType(v as "start" | "end")}>
                      <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="start">Start</SelectItem>
                        <SelectItem value="end">End</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input className="h-8 text-xs" type="number" step="0.5" value={meterVal} onChange={(e) => setMeterVal(e.target.value)} />
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full"
                      onClick={() =>
                        recordMeterReading({
                          workOrderId: activeWo.id,
                          readingType: meterType,
                          engineHours: Number(meterVal) || 0,
                        })
                      }
                    >
                      Save reading
                    </Button>
                  </div>

                  <div className="space-y-2 rounded-md border p-3">
                    <Label className="flex items-center gap-1 text-xs">
                      <Fuel className="size-3.5" /> Quick fuel (L)
                    </Label>
                    <Input className="h-8 text-xs" type="number" min={1} value={fuelLiters} onChange={(e) => setFuelLiters(e.target.value)} />
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full"
                      onClick={() =>
                        recordFuel({
                          workOrderId: activeWo.id,
                          liters: Number(fuelLiters) || 0,
                          ratePerLiterInr: 95,
                        })
                      }
                    >
                      Log diesel
                    </Button>
                  </div>

                  <div className="space-y-2 rounded-md border p-3">
                    <Label className="flex items-center gap-1 text-xs">
                      <ShieldCheck className="size-3.5" /> Farmer confirm
                    </Label>
                    <Select value={confirmMethod} onValueChange={(v) => v && setConfirmMethod(v as typeof confirmMethod)}>
                      <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="otp">OTP</SelectItem>
                        <SelectItem value="signature">Signature</SelectItem>
                        <SelectItem value="manual">Manual</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full"
                      onClick={() =>
                        recordFarmerConfirmation({
                          workOrderId: activeWo.id,
                          farmerName: activeWo.customerName,
                          method: confirmMethod,
                          otpVerified: confirmMethod === "otp",
                        })
                      }
                    >
                      Capture confirm
                    </Button>
                  </div>
                </div>

                {/* Timeline */}
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Timeline (`work_order_events`)
                  </h4>
                  <div className="max-h-48 space-y-2 overflow-y-auto rounded-md border p-3">
                    {activeWo.events.map((ev) => (
                      <div key={ev.id} className="flex items-start justify-between gap-2 border-b pb-2 text-xs last:border-b-0 last:pb-0">
                        <span>
                          <strong className="capitalize">{ev.eventType.replace("_", " ")}:</strong>{" "}
                          {ev.summary}
                        </span>
                        <span className="shrink-0 text-[11px] text-muted-foreground">{ev.actor}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setSelected(null)}>
                  Close
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
