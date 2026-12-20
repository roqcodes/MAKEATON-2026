"use client";


import { ErpTable } from "@/components/erp/erp-table";
import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Fuel,
  Gauge,
  Pause,
  Play,
  Ruler,
  ShieldCheck,
  Trash2,
  Wheat,
} from "lucide-react";

import { Stat, StatStrip } from "@/components/erp/stat";
import { PageHeader } from "@/components/erp/page-header";
import {
  TableControlsBar,
  TablePagination,
  useTableControls,
  type FilterOption,
  type SortOption,
} from "@/components/erp/table-controls";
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
  type FuelEntry,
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

const WO_STATUS_FILTERS: FilterOption[] = [
  { value: "draft", label: "Draft" },
  { value: "scheduled", label: "Scheduled" },
  { value: "in_progress", label: "In progress" },
  { value: "paused", label: "Paused" },
  { value: "disputed", label: "Disputed" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const WO_SORTS: SortOption<WorkOrder>[] = [
  { value: "date", label: "Scheduled date", compare: (a, b) => a.scheduledDate.localeCompare(b.scheduledDate) },
  { value: "woNo", label: "WO #", compare: (a, b) => a.workOrderNo.localeCompare(b.workOrderNo) },
  { value: "customer", label: "Customer", compare: (a, b) => a.customerName.localeCompare(b.customerName) },
  { value: "acres", label: "Booked acres", compare: (a, b) => a.bookedAcres - b.bookedAcres },
];

const FUEL_SORTS: SortOption<FuelEntry>[] = [
  { value: "date", label: "Date", compare: (a, b) => a.filledAt.localeCompare(b.filledAt) },
  { value: "machine", label: "Machine", compare: (a, b) => a.machineName.localeCompare(b.machineName) },
  { value: "liters", label: "Liters", compare: (a, b) => a.liters - b.liters },
  { value: "cost", label: "Cost", compare: (a, b) => a.costInr - b.costInr },
];

export default function WorkOrdersPage() {
  const {
    state,
    startWorkOrder,
    pauseWorkOrder,
    recordMeterReading,
    recordJobMeasurement,
    recordFuel,
    deleteFuel,
    recordFarmerConfirmation,
    resolveDispute,
    completeWorkOrder,
    markFollowUpBooked,
  } = useOperations();

  const woTable = useTableControls({
    items: state.workOrders,
    searchText: (w) => `${w.workOrderNo} ${w.bookingNo} ${w.customerName} ${w.villageName} ${w.serviceName} ${w.machineName} ${w.operatorName} ${w.status}`,
    filterValue: (w) => w.status,
    sortOptions: WO_SORTS,
    defaultSort: "date",
  });
  const fuelTable = useTableControls({
    items: state.fuelEntries,
    searchText: (f) => `${f.machineName} ${f.liters} ${f.costInr}`,
    sortOptions: FUEL_SORTS,
    defaultSort: "date",
  });

  const [selected, setSelected] = React.useState<WorkOrder | null>(null);
  const [meterVal, setMeterVal] = React.useState("");
  const [meterType, setMeterType] = React.useState<"start" | "end">("start");
  const [acresVal, setAcresVal] = React.useState("");
  const [fuelLiters, setFuelLiters] = React.useState("20");
  const [confirmMethod, setConfirmMethod] = React.useState<"otp" | "signature" | "manual">("otp");
  const [resolvedAcres, setResolvedAcres] = React.useState("5.6");
  const [fuelToDelete, setFuelToDelete] = React.useState<FuelEntry | null>(null);
  const [deletingFuel, setDeletingFuel] = React.useState(false);
  const [completeDialogOpen, setCompleteDialogOpen] = React.useState(false);
  const [operatorHoursVal, setOperatorHoursVal] = React.useState("");
  const [completingWo, setCompletingWo] = React.useState(false);
  const [breakdownDialogOpen, setBreakdownDialogOpen] = React.useState(false);
  const [breakdownSeverity, setBreakdownSeverity] = React.useState<"low" | "medium" | "high" | "critical">("high");
  const [breakdownNote, setBreakdownNote] = React.useState("");
  const [pausingBreakdown, setPausingBreakdown] = React.useState(false);

  const openCompleteDialog = (wo: WorkOrder) => {
    const suggested =
      wo.meterStart != null && wo.meterEnd != null
        ? Math.max(Math.round((wo.meterEnd - wo.meterStart) * 100) / 100, 0.5)
        : 1;
    setOperatorHoursVal(String(suggested));
    setCompleteDialogOpen(true);
  };

  const activeWo = selected
    ? state.workOrders.find((w) => w.id === selected.id) ?? selected
    : null;

  const openManage = (wo: WorkOrder) => {
    setSelected(wo);
    const initialType: "start" | "end" =
      wo.meterStart == null && (wo.status === "scheduled" || wo.status === "draft") ? "start" : "end";
    setMeterType(initialType);
    const initialMeter = initialType === "start" ? wo.meterStart : (wo.meterEnd ?? wo.meterStart);
    setMeterVal(initialMeter != null ? String(initialMeter) : "");
    setAcresVal(String(wo.measurement?.areaAcres ?? wo.bookedAcres ?? ""));
  };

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

      <div className="erp-page-body">
        <StatStrip>
          <Stat compact icon={Play} label="Work orders" value={String(state.workOrders.length)} />
          <Stat
            compact
            icon={AlertTriangle}
            tone="danger"
            label="Disputed acreage"
            value={String(disputedCount)}
          />
          <Stat compact icon={Fuel} tone="warning" label="Diesel logged" value={`${totalFuelLiters} L`} />
          <Stat
            compact
            icon={Wheat}
            tone="info"
            label="Reaper follow-ups"
            value={String(state.followUps.filter((f) => f.status === "suggested").length)}
          />
        </StatStrip>

        <Tabs defaultValue="orders" className="space-y-4">
          <TabsList>
            <TabsTrigger value="orders">Work orders ({state.workOrders.length})</TabsTrigger>
            <TabsTrigger value="fuel">Diesel log ({state.fuelEntries.length})</TabsTrigger>
            <TabsTrigger value="followups">
              Straw reaper follow-ups ({state.followUps.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="orders" className="space-y-3">
            <TableControlsBar
              controls={woTable}
              placeholder="Search WO #, customer, machine, operator…"
              filterLabel="Status"
              filterOptions={WO_STATUS_FILTERS}
              sortOptions={WO_SORTS}
            />
            <ErpTable>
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
                  {woTable.pageItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="py-10 text-center text-sm text-muted-foreground">
                        {woTable.hasActiveFilters
                          ? "No work orders match your search or filter."
                          : "No work orders yet. Allocate a booking on Schedule & dispatch to create one."}
                      </TableCell>
                    </TableRow>
                  ) : (
                    woTable.pageItems.map((wo) => {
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
                          <Button size="sm" variant="outline" onClick={() => openManage(wo)}>
                            Manage
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                  )}
                </TableBody>
              </Table></ErpTable>
            <TablePagination controls={woTable} />
          </TabsContent>

          <TabsContent value="fuel" className="space-y-3">
            <TableControlsBar
              controls={fuelTable}
              placeholder="Search machine, liters, cost…"
              sortOptions={FUEL_SORTS}
            />
            <ErpTable>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Machine</TableHead>
                    <TableHead className="text-right">Liters</TableHead>
                    <TableHead className="text-right">Rate/L</TableHead>
                    <TableHead className="text-right">Cost</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {fuelTable.pageItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="py-6 text-center text-sm text-muted-foreground">
                        {fuelTable.hasActiveFilters
                          ? "No diesel entries match your search."
                          : "No diesel log entries recorded."}
                      </TableCell>
                    </TableRow>
                  ) : (
                    fuelTable.pageItems.map((f) => (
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
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-muted-foreground hover:text-destructive"
                          aria-label={`Delete diesel log for ${f.machineName}`}
                          onClick={() => setFuelToDelete(f)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                  )}
                </TableBody>
              </Table></ErpTable>
            <TablePagination controls={fuelTable} />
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
                        Create booking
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
                  {activeWo.status === "scheduled" || activeWo.status === "draft" ? (
                    <Button
                      size="sm"
                      onClick={() => {
                        const startHours =
                          activeWo.meterStart == null && meterType === "start" && meterVal.trim() !== ""
                            ? Number(meterVal)
                            : undefined;
                        void startWorkOrder(
                          activeWo.id,
                          startHours != null && !Number.isNaN(startHours) ? startHours : undefined,
                        );
                      }}
                    >
                      <Play className="mr-1.5 size-3.5" />
                      Start WO
                    </Button>
                  ) : null}
                  {activeWo.status === "paused" ? (
                    <Button size="sm" onClick={() => startWorkOrder(activeWo.id)}>
                      <Play className="mr-1.5 size-3.5" />
                      Resume WO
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
                        onClick={() => {
                          setBreakdownSeverity("high");
                          setBreakdownNote("");
                          setBreakdownDialogOpen(true);
                        }}
                      >
                        <Pause className="mr-1.5 size-3.5" />
                        Pause (breakdown)
                      </Button>
                      <Button size="sm" onClick={() => openCompleteDialog(activeWo)}>
                        <CheckCircle2 className="mr-1.5 size-3.5" />
                        Complete WO
                      </Button>
                    </>
                  ) : null}
                  {isWorkOrderBillingReady(activeWo) ? (
                    <Button
                      size="sm"
                      variant="outline"
                      nativeButton={false}
                      render={<Link href="/finance/invoices" />}
                    >
                      Create invoice
                    </Button>
                  ) : null}
                </div>

                {/* Meter Reading + Acres Worked + Fuel + Confirmation */}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-2 rounded-md border p-3">
                    <Label className="flex items-center gap-1 text-xs">
                      <Gauge className="size-3.5" /> Meter reading
                    </Label>
                    <Select
                      value={meterType}
                      onValueChange={(v) => {
                        if (!v) return;
                        const nextType = v as "start" | "end";
                        setMeterType(nextType);
                        const existing =
                          nextType === "start" ? activeWo.meterStart : activeWo.meterEnd;
                        if (existing != null) setMeterVal(String(existing));
                      }}
                    >
                      <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="start">Start</SelectItem>
                        <SelectItem value="end">End</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input
                      className="h-8 text-xs"
                      type="number"
                      min={0}
                      step="0.5"
                      placeholder="Engine hours"
                      value={meterVal}
                      onChange={(e) => setMeterVal(e.target.value)}
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Start: {activeWo.meterStart ?? "—"} h · End: {activeWo.meterEnd ?? "—"} h
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full"
                      disabled={meterVal.trim() === "" || Number(meterVal) < 0 || Number.isNaN(Number(meterVal))}
                      onClick={() =>
                        recordMeterReading({
                          workOrderId: activeWo.id,
                          readingType: meterType,
                          engineHours: Number(meterVal),
                        })
                      }
                    >
                      Save reading
                    </Button>
                  </div>

                  <div className="space-y-2 rounded-md border p-3">
                    <Label className="flex items-center gap-1 text-xs">
                      <Ruler className="size-3.5" /> Acres worked
                    </Label>
                    <Input
                      className="h-8 text-xs"
                      type="number"
                      min="0.1"
                      step="0.1"
                      placeholder={String(activeWo.bookedAcres)}
                      value={acresVal}
                      onChange={(e) => setAcresVal(e.target.value)}
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Booked: {activeWo.bookedAcres} ac
                      {activeWo.measurement ? ` · Recorded: ${activeWo.measurement.areaAcres} ac` : ""}
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full"
                      disabled={!(Number(acresVal) > 0)}
                      onClick={() =>
                        recordJobMeasurement({
                          workOrderId: activeWo.id,
                          areaAcres: Number(acresVal),
                          idleMinutes: 0,
                          isDisputed: false,
                        })
                      }
                    >
                      Save acres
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
                    <p className="text-[11px] text-muted-foreground">
                      {activeWo.farmerConfirmation
                        ? `Confirmed (${activeWo.farmerConfirmation.method})`
                        : "Not confirmed yet"}
                    </p>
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

      <Dialog
        open={breakdownDialogOpen && !!activeWo}
        onOpenChange={(open) => !open && !pausingBreakdown && setBreakdownDialogOpen(false)}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Pause for breakdown ({activeWo?.workOrderNo})</DialogTitle>
            <DialogDescription>
              This pauses the job, marks {activeWo?.machineName || "the machine"} as down, and sends a breakdown ticket &amp; alert to the mechanics tab.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4 py-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!activeWo) return;
              setPausingBreakdown(true);
              const ok = await pauseWorkOrder(activeWo.id, "breakdown", {
                severity: breakdownSeverity,
                description: breakdownNote.trim() || undefined,
              });
              setPausingBreakdown(false);
              if (ok) {
                setBreakdownDialogOpen(false);
                setBreakdownNote("");
              }
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="bd-severity">Severity</Label>
              <Select
                value={breakdownSeverity}
                onValueChange={(v) =>
                  v && setBreakdownSeverity(v as "low" | "medium" | "high" | "critical")
                }
              >
                <SelectTrigger id="bd-severity">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bd-note">Issue description (optional)</Label>
              <Input
                id="bd-note"
                placeholder="e.g. Hydraulic leak, engine overheating…"
                value={breakdownNote}
                onChange={(e) => setBreakdownNote(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={pausingBreakdown}
                onClick={() => setBreakdownDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={pausingBreakdown}>
                {pausingBreakdown ? "Sending…" : "Pause & alert mechanics"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={completeDialogOpen && !!activeWo}
        onOpenChange={(open) => !open && !completingWo && setCompleteDialogOpen(false)}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Complete {activeWo?.workOrderNo}</DialogTitle>
            <DialogDescription>
              Enter the operator&apos;s actual working hours for payroll. Engine meter readings stay separate for machine maintenance and hourly billing.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4 py-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!activeWo) return;
              const hours = Number(operatorHoursVal);
              if (!Number.isFinite(hours) || hours < 0) return;
              setCompletingWo(true);
              const ok = await completeWorkOrder(activeWo.id, hours);
              setCompletingWo(false);
              if (ok) setCompleteDialogOpen(false);
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="complete-operator-hours">Operator working hours</Label>
              <Input
                id="complete-operator-hours"
                type="number"
                min="0"
                step="0.25"
                value={operatorHoursVal}
                onChange={(e) => setOperatorHoursVal(e.target.value)}
              />
              <p className="text-[11px] text-muted-foreground">
                {activeWo?.meterStart != null && activeWo?.meterEnd != null
                  ? `Engine meter delta: ${Math.max(Math.round((activeWo.meterEnd - activeWo.meterStart) * 100) / 100, 0.5)} h (${activeWo.meterStart} → ${activeWo.meterEnd} h)`
                  : "No start/end meter pair recorded — defaults to 1 h if left unchanged."}
              </p>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={completingWo}
                onClick={() => setCompleteDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  completingWo ||
                  operatorHoursVal.trim() === "" ||
                  Number(operatorHoursVal) < 0 ||
                  Number.isNaN(Number(operatorHoursVal))
                }
              >
                {completingWo ? "Completing…" : "Complete WO"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!fuelToDelete} onOpenChange={(open) => !open && !deletingFuel && setFuelToDelete(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete diesel log?</DialogTitle>
            <DialogDescription>
              {fuelToDelete
                ? `Remove ${fuelToDelete.liters} L (${formatInr(fuelToDelete.costInr)}) logged for ${fuelToDelete.machineName || "this machine"}?`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={deletingFuel}
              onClick={() => setFuelToDelete(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deletingFuel || !fuelToDelete}
              onClick={async () => {
                if (!fuelToDelete) return;
                setDeletingFuel(true);
                const ok = await deleteFuel(fuelToDelete.id);
                setDeletingFuel(false);
                if (ok) setFuelToDelete(null);
              }}
            >
              {deletingFuel ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
