"use client";


import { ErpTable } from "@/components/erp/erp-table";
import Link from "next/link";
import * as React from "react";
import {
  ArrowUpDown,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  ListOrdered,
  MessageSquareText,
  Plus,
  Tractor,
  UserX,
  Wrench,
  XCircle,
} from "lucide-react";

import { PageHeader } from "@/components/erp/page-header";
import { Stat, StatStrip } from "@/components/erp/stat";
import {
  TableControlsBar,
  TablePagination,
  useTableControls,
  type FilterOption,
  type SortOption,
} from "@/components/erp/table-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { Textarea } from "@/components/ui/textarea";
import { HindiConfirmationPreview } from "@/features/bookings/components/hindi-confirmation-preview";
import { QueuePositionBadge } from "@/features/bookings/components/queue-position-badge";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { createRecordedBookingAction } from "@/features/bookings/actions";
import { useOrchestration } from "@/features/orchestration/orchestration-store";
import { useWorkspace } from "@/features/workspace/workspace-context";
import {
  approveReservedToolRecord,
  cancelToolRentalRecord,
  checkoutToolRecord,
  runOverdueCheckRecord,
} from "@/lib/server/workspace-mutate";
import type { ConditionGrade } from "@/lib/domain/status";
import type { BookingFormOptions } from "@/lib/services/bookings";
import { formatInr, type ToolRental } from "@/lib/domain/fleet";
import {
  compareQueueOrder,
  type BookingConfirmationEntry,
  type BookingRecord,
  type BookingStatusHistoryEntry,
} from "@/lib/domain/orchestration";
import type { BookingStatus } from "@/lib/domain/status";
import { reorderQueueSchema } from "@/lib/validation/orchestration";

const bookingStatusStyles: Record<BookingStatus, string> = {
  enquiry: "bg-muted text-muted-foreground",
  quoted: "bg-warning/15 text-warning-foreground border-warning/30",
  confirmed: "bg-info/15 text-info border-info/30",
  queued: "bg-primary/10 text-primary border-primary/20",
  scheduled: "bg-success/15 text-success border-success/30",
  in_service: "bg-primary/15 text-primary border-primary/30",
  completed: "bg-success/20 text-success border-success/40",
  cancelled: "bg-muted text-muted-foreground",
  no_show: "bg-destructive/10 text-destructive border-destructive/30",
};

const BOOKING_STATUS_FILTERS: FilterOption[] = [
  { value: "enquiry", label: "Enquiry" },
  { value: "quoted", label: "Quoted" },
  { value: "confirmed", label: "Confirmed" },
  { value: "queued", label: "Queued" },
  { value: "scheduled", label: "Scheduled" },
  { value: "in_service", label: "In service" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "no_show", label: "No show" },
];

const BOOKING_SORTS: SortOption<BookingRecord>[] = [
  { value: "date", label: "Created date", compare: (a, b) => a.createdAt.localeCompare(b.createdAt) },
  { value: "bookingNo", label: "Booking #", compare: (a, b) => a.bookingNo.localeCompare(b.bookingNo) },
  { value: "customer", label: "Customer", compare: (a, b) => a.customerName.localeCompare(b.customerName) },
  { value: "rate", label: "Rate", compare: (a, b) => a.agreedRateInr - b.agreedRateInr },
];

const TOOL_RENTAL_FILTERS: FilterOption[] = [
  { value: "reserved", label: "Reserved" },
  { value: "checked_out", label: "Checked out" },
  { value: "overdue", label: "Overdue" },
  { value: "returned", label: "Returned" },
  { value: "cancelled", label: "Cancelled" },
];

const TOOL_RENTAL_SORTS: SortOption<ToolRental>[] = [
  { value: "due", label: "Due date", compare: (a, b) => a.dueBackAt.localeCompare(b.dueBackAt) },
  { value: "rate", label: "Daily rate", compare: (a, b) => a.dailyRateInr - b.dailyRateInr },
  { value: "deposit", label: "Deposit", compare: (a, b) => a.depositInr - b.depositInr },
];

const AUDIT_SORTS: SortOption<BookingStatusHistoryEntry>[] = [
  { value: "time", label: "Time", compare: (a, b) => a.createdAt.localeCompare(b.createdAt) },
  { value: "bookingNo", label: "Booking #", compare: (a, b) => a.bookingNo.localeCompare(b.bookingNo) },
];

export function DispatchBookings({
  embedded = false,
  options,
}: {
  embedded?: boolean;
  options?: BookingFormOptions;
}) {
  const router = useRouter();
  const { state, confirmBooking, enqueueBooking, reorderQueue, cancelBooking, markNoShow } = useOrchestration();
  const fleetState = useWorkspace().fleet;

  const bookingsTable = useTableControls({
    items: state.bookings,
    searchText: (b) => `${b.bookingNo} ${b.customerName} ${b.serviceName} ${b.villageName} ${b.status}`,
    filterValue: (b) => b.status,
    sortOptions: BOOKING_SORTS,
    defaultSort: "date",
  });
  const rentalsTable = useTableControls({
    items: fleetState.toolRentals,
    searchText: (r) => {
      const tool = fleetState.tools.find((t) => t.id === r.toolId);
      const cust = fleetState.customers.find((c) => c.id === r.customerId);
      return `${tool?.name ?? ""} ${cust?.displayName ?? ""} ${r.status}`;
    },
    filterValue: (r) => r.status,
    sortOptions: TOOL_RENTAL_SORTS,
    defaultSort: "due",
  });
  const auditTable = useTableControls({
    items: state.statusHistory,
    searchText: (h) => `${h.bookingNo} ${h.fromStatus ?? ""} ${h.toStatus} ${h.reason} ${h.actor}`,
    sortOptions: AUDIT_SORTS,
    defaultSort: "time",
  });
  const formOptions = options ?? { customers: [], fields: [], services: [] };
  const [createOpen, setCreateOpen] = React.useState(false);
  const [createKind, setCreateKind] = React.useState<"service" | "tool">("service");
  const [reorderTarget, setReorderTarget] = React.useState<BookingRecord | null>(null);
  const [newPos, setNewPos] = React.useState("1");
  const [auditReason, setAuditReason] = React.useState("");
  const [previewConf, setPreviewConf] = React.useState<BookingConfirmationEntry | null>(null);

  // Create form state
  const [customerId, setCustomerId] = React.useState(formOptions.customers[0]?.id ?? "");
  const [fieldId, setFieldId] = React.useState(
    formOptions.fields.find((field) => field.customerId === formOptions.customers[0]?.id)?.id ?? "",
  );
  const [areaAcres, setAreaAcres] = React.useState("1");
  const availableMachines = React.useMemo(
    () => fleetState.machines.filter((m) => m.status === "available"),
    [fleetState.machines],
  );
  const [quoteMode, setQuoteMode] = React.useState<"service" | "fleet">("service");
  const [selectedServiceId, setSelectedServiceId] = React.useState(formOptions.services[0]?.id ?? "");
  const [selectedAssetId, setSelectedAssetId] = React.useState("");
  const [channel, setChannel] = React.useState<"phone" | "whatsapp" | "walk_in">("phone");

  React.useEffect(() => {
    if (!selectedAssetId && availableMachines[0]) {
      setSelectedAssetId(availableMachines[0].id);
    }
  }, [selectedAssetId, availableMachines]);
  React.useEffect(() => {
    if (!selectedServiceId && formOptions.services[0]) {
      setSelectedServiceId(formOptions.services[0].id);
    }
  }, [selectedServiceId, formOptions.services]);
  const [preferredDate, setPreferredDate] = React.useState("");
  const [preferredTimeWindow, setPreferredTimeWindow] = React.useState("morning");
  const [notes, setNotes] = React.useState("");

  // Tool rental form state
  const availableTools = React.useMemo(
    () => fleetState.tools.filter((t) => t.qtyAvailable > 0),
    [fleetState.tools],
  );
  const [toolId, setToolId] = React.useState("");
  const [toolCustomerId, setToolCustomerId] = React.useState(formOptions.customers[0]?.id ?? "");
  const [toolStartDate, setToolStartDate] = React.useState(() => new Date().toISOString().slice(0, 10));
  const [toolEndDate, setToolEndDate] = React.useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [toolDepositInr, setToolDepositInr] = React.useState("0");
  const [toolCondition, setToolCondition] = React.useState<ConditionGrade>("good");
  const [toolNotes, setToolNotes] = React.useState("");
  const [toolSubmitting, setToolSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (!toolId && availableTools[0]) {
      setToolId(availableTools[0].id);
      setToolDepositInr(String(availableTools[0].defaultDepositInr ?? 0));
    }
  }, [toolId, availableTools]);

  const selectedTool = fleetState.tools.find((t) => t.id === toolId) ?? null;
  const rentalDays = React.useMemo(() => {
    const s = new Date(toolStartDate).getTime();
    const e = new Date(toolEndDate).getTime();
    if (!Number.isFinite(s) || !Number.isFinite(e) || e <= s) return 1;
    return Math.max(Math.round((e - s) / (24 * 60 * 60 * 1000)), 1);
  }, [toolStartDate, toolEndDate]);
  const estimatedToolRent = selectedTool ? rentalDays * selectedTool.dailyRateInr : 0;

  const handleToolRentalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!toolCustomerId || !toolId) {
      toast.error("Choose a farmer and an available tool.");
      return;
    }
    if (toolEndDate <= toolStartDate) {
      toast.error("End date must be after start date.");
      return;
    }
    setToolSubmitting(true);
    const res = await checkoutToolRecord({
      customerId: toolCustomerId,
      toolId,
      checkedOutAt: `${toolStartDate}T09:00:00.000Z`,
      dueBackAt: `${toolEndDate}T18:00:00.000Z`,
      depositInr: Number(toolDepositInr) || 0,
      conditionGrade: toolCondition,
      notes: toolNotes,
    });
    setToolSubmitting(false);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    toast.success("Tool rental created with deposit held.");
    setToolNotes("");
    setCreateOpen(false);
    router.refresh();
  };

  const handleRunOverdue = async () => {
    const res = await runOverdueCheckRecord();
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    if (res.data.markedCount > 0) {
      toast.warning(`${res.data.markedCount} rental(s) marked overdue.`);
    } else {
      toast.success("No overdue tool rentals found.");
    }
    router.refresh();
  };

  const queuedSeedDrills = state.bookings
    .filter((b) => b.status === "queued" && b.serviceCode === "SEED_DRILL")
    .sort(compareQueueOrder);
  const otherQueued = state.bookings
    .filter((b) => b.status === "queued" && b.serviceCode !== "SEED_DRILL")
    .sort(compareQueueOrder);

  const confirmedCount = state.bookings.filter((b) => b.status === "confirmed").length;
  const scheduledCount = state.bookings.filter((b) => b.status === "scheduled").length;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const field = formOptions.fields.find((item) => item.id === fieldId);
    if (!customerId || !field) {
      toast.error("Choose a saved farmer and one of their fields.");
      return;
    }
    if (quoteMode === "service") {
      if (!selectedServiceId) {
        toast.error("Choose a service (e.g., Seed Drill).");
        return;
      }
    } else {
      const machine = availableMachines.find((item) => item.id === selectedAssetId);
      if (!machine) {
        toast.error("Choose an available fleet machine.");
        return;
      }
    }
    const result = await createRecordedBookingAction({
      customerId,
      fieldId: field.id,
      ...(quoteMode === "service"
        ? { serviceCatalogItemId: selectedServiceId }
        : { assetId: selectedAssetId }),
      estimatedQuantity: Number(areaAcres) || field.areaAcres,
      channel,
      preferredDate: preferredDate || undefined,
      preferredTimeWindow: preferredTimeWindow || undefined,
      notes: notes || undefined,
    });
    if (!result.ok) {
      toast.error(result.error.message);
      return;
    }
    toast.success(`Saved ${result.data.bookingNo}`);
    setCreateOpen(false);
    router.refresh();
  };

  const handleReorder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reorderTarget) return;
    const parsed = reorderQueueSchema.safeParse({
      bookingId: reorderTarget.id,
      newPosition: Number(newPos),
      reason: auditReason,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Check reorder details.");
      return;
    }
    const ok = await reorderQueue(parsed.data);
    if (ok) {
      setReorderTarget(null);
      setAuditReason("");
    }
  };

  const getLatestConfirmation = (bookingId: string) =>
    state.confirmations.find((c) => c.bookingId === bookingId) ?? null;

  return (
    <div className="flex flex-1 flex-col">
      {embedded ? null : (
        <PageHeader
          title="Dispatch session"
          description="Quotes, confirmations, queue, and scheduling."
          crumbs={[{ label: "Bookings", href: "/bookings" }, { label: "Dispatch session" }]}
          actions={
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="mr-1.5 size-4" />
              Session quote
            </Button>
          }
        />
      )}

      <div className={embedded ? "flex flex-col gap-4" : "erp-page-body"}>
        {embedded ? (
          <div className="flex justify-end">
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="mr-1.5 size-4" />
              Session quote
            </Button>
          </div>
        ) : null}
        <StatStrip className="erp-scroll-x flex-nowrap sm:flex-wrap">
          <Stat compact icon={CalendarCheck} label="Total bookings" value={String(state.bookings.length)} />
          <Stat compact icon={ListOrdered} tone="info" label="Seed drill queue" value={String(queuedSeedDrills.length)} />
          <Stat compact icon={CheckCircle2} tone="success" label="Confirmed" value={String(confirmedCount)} />
          <Stat compact icon={CalendarDays} label="Scheduled" value={String(scheduledCount)} />
        </StatStrip>

        <Tabs defaultValue="all" className="space-y-4">
          <TabsList>
            <TabsTrigger value="queue">
              Seed drill queue ({queuedSeedDrills.length})
            </TabsTrigger>
            <TabsTrigger value="all">Field services ({state.bookings.length})</TabsTrigger>
            <TabsTrigger value="tools">Tool rentals ({fleetState.toolRentals.length})</TabsTrigger>
            <TabsTrigger value="audit">
              Audit & confirmations ({state.statusHistory.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="queue" className="space-y-4">
            <ErpTable>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-20">Position</TableHead>
                    <TableHead>Booking</TableHead>
                    <TableHead>Farmer & group</TableHead>
                    <TableHead>Village / Field</TableHead>
                    <TableHead className="text-right">Area</TableHead>
                    <TableHead className="text-right">Agreed rate</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {queuedSeedDrills.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="py-10 text-center text-sm text-muted-foreground">
                        Queue is clear! All confirmed seed drill bookings have been scheduled.
                      </TableCell>
                    </TableRow>
                  ) : (
                    queuedSeedDrills.map((b) => (
                      <TableRow key={b.id}>
                        <TableCell>
                          <QueuePositionBadge position={b.queuePosition} />
                        </TableCell>
                        <TableCell className="font-mono text-xs font-semibold">
                          {b.bookingNo}
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{b.customerName}</div>
                          {b.farmerGroupLabel ? (
                            <Badge
                              variant="outline"
                              className="mt-0.5 border-success/30 bg-success/10 text-[10px] text-success"
                            >
                              {b.farmerGroupLabel} (−{b.groupDiscountBps / 100}%)
                            </Badge>
                          ) : null}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {b.villageName} · {b.fieldLabel}
                        </TableCell>
                        <TableCell className="tabular-nums text-right">{b.areaAcres} ac</TableCell>
                        <TableCell className="tabular-nums text-right">
                          {formatInr(b.agreedRateInr)}/{b.pricingUnit}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setReorderTarget(b);
                                setNewPos(String(b.queuePosition ?? 1));
                                setAuditReason("");
                              }}
                            >
                              <ArrowUpDown className="mr-1.5 size-3.5" />
                              Reorder (audit)
                            </Button>
                            <Button
                              size="sm"
                              nativeButton={false}
                              render={<Link href="/schedule" />}
                            >
                              <CalendarDays className="mr-1.5 size-3.5" />
                              Schedule
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table></ErpTable>
            {otherQueued.length > 0 ? (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-muted-foreground">
                  Other queued bookings ({otherQueued.length})
                </h3>
                <ErpTable>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-20">Position</TableHead>
                        <TableHead>Booking</TableHead>
                        <TableHead>Service</TableHead>
                        <TableHead>Farmer</TableHead>
                        <TableHead className="text-right">Agreed rate</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {otherQueued.map((b) => (
                        <TableRow key={b.id}>
                          <TableCell>
                            <QueuePositionBadge position={b.queuePosition} />
                          </TableCell>
                          <TableCell className="font-mono text-xs font-semibold">
                            {b.bookingNo}
                          </TableCell>
                          <TableCell className="text-sm">{b.serviceName}</TableCell>
                          <TableCell className="font-medium">{b.customerName}</TableCell>
                          <TableCell className="tabular-nums text-right">
                            {formatInr(b.agreedRateInr)}/{b.pricingUnit}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1.5">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setReorderTarget(b);
                                  setNewPos(String(b.queuePosition ?? 1));
                                  setAuditReason("");
                                }}
                              >
                                <ArrowUpDown className="mr-1.5 size-3.5" />
                                Reorder
                              </Button>
                              <Button
                                size="sm"
                                nativeButton={false}
                                render={<Link href="/schedule" />}
                              >
                                <CalendarDays className="mr-1.5 size-3.5" />
                                Schedule
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ErpTable>
              </div>
            ) : null}
          </TabsContent>

          <TabsContent value="all" className="space-y-3">
            <TableControlsBar
              controls={bookingsTable}
              placeholder="Search booking #, customer, fleet, village…"
              filterLabel="Status"
              filterOptions={BOOKING_STATUS_FILTERS}
              sortOptions={BOOKING_SORTS}
            />
            <ErpTable>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Booking</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Service</TableHead>
                    <TableHead>Village</TableHead>
                    <TableHead className="text-right">Quote rate</TableHead>
                    <TableHead>Queue</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bookingsTable.pageItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="py-10 text-center text-sm text-muted-foreground">
                        {bookingsTable.hasActiveFilters
                          ? "No bookings match your search or filter."
                          : "No field service bookings yet."}
                      </TableCell>
                    </TableRow>
                  ) : (
                    bookingsTable.pageItems.map((b) => {
                      const conf = getLatestConfirmation(b.id);
                      return (
                        <TableRow key={b.id}>
                          <TableCell className="font-mono text-xs font-semibold">
                            <div>{b.bookingNo}</div>
                            {b.source === "mobile" ? (
                              <Badge variant="outline" className="mt-0.5 text-[10px] border-primary/30 text-primary">
                                Mobile
                              </Badge>
                            ) : null}
                          </TableCell>
                          <TableCell>
                            <div className="font-medium">{b.customerName}</div>
                            {b.farmerGroupLabel ? (
                              <div className="text-[11px] text-success">{b.farmerGroupLabel}</div>
                            ) : null}
                            {b.preferredDate ? (
                              <div className="text-[11px] text-muted-foreground">
                                Pref: {b.preferredDate}
                                {b.preferredTimeWindow ? ` · ${b.preferredTimeWindow}` : ""}
                              </div>
                            ) : null}
                          </TableCell>
                          <TableCell className="text-sm">{b.serviceName}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {b.villageName}
                          </TableCell>
                          <TableCell className="tabular-nums text-right">
                            {formatInr(b.agreedRateInr)}/{b.pricingUnit}
                          </TableCell>
                          <TableCell>
                            <QueuePositionBadge position={b.queuePosition} />
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={`capitalize ${bookingStatusStyles[b.status]}`}
                            >
                              {b.status.replace("_", " ")}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1.5">
                              {b.status === "quoted" || b.status === "enquiry" ? (
                                <Button
                                  size="sm"
                                  variant="default"
                                  onClick={() => confirmBooking(b.id)}
                                >
                                  <CheckCircle2 className="mr-1 size-3.5" />
                                  Confirm
                                </Button>
                              ) : null}
                              {b.status === "confirmed" ? (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => enqueueBooking(b.id)}
                                >
                                  <ListOrdered className="mr-1 size-3.5" />
                                  Enqueue
                                </Button>
                              ) : null}
                              {conf ? (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setPreviewConf(conf)}
                                  title="Preview Hindi confirmation"
                                >
                                  <MessageSquareText className="size-4" />
                                </Button>
                              ) : null}
                              {b.status === "scheduled" || b.status === "confirmed" ? (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => markNoShow(b.id)}
                                  title="Mark no-show"
                                >
                                  <UserX className="size-4 text-muted-foreground" />
                                </Button>
                              ) : null}
                              {b.status !== "completed" && b.status !== "cancelled" && b.status !== "no_show" ? (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => cancelBooking(b.id, "Cancelled from ERP bookings")}
                                  title="Cancel booking"
                                >
                                  <XCircle className="size-4 text-destructive" />
                                </Button>
                              ) : null}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table></ErpTable>
            <TablePagination controls={bookingsTable} />
          </TabsContent>

          <TabsContent value="tools" className="space-y-3">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground">
                Self-service sprayers, pumps, and small tools (no operator, daily rate + refundable deposit).
              </p>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={handleRunOverdue}>
                  Check overdue
                </Button>
                <Button variant="outline" size="sm" nativeButton={false} render={<Link href="/fleet/tool-rentals" />}>
                  <Wrench className="mr-1.5 size-3.5" />
                  Returns & fines
                </Button>
              </div>
            </div>
            <TableControlsBar
              controls={rentalsTable}
              placeholder="Search tool, customer…"
              filterLabel="Status"
              filterOptions={TOOL_RENTAL_FILTERS}
              sortOptions={TOOL_RENTAL_SORTS}
            />
            <ErpTable>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tool</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Due back</TableHead>
                    <TableHead className="text-right">Daily rate</TableHead>
                    <TableHead className="text-right">Deposit</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rentalsTable.pageItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="py-10 text-center text-sm text-muted-foreground">
                        {rentalsTable.hasActiveFilters
                          ? "No tool rentals match your search or filter."
                          : "No tool rentals yet. Reserve or check out tools under Fleet → Tool rentals."}
                      </TableCell>
                    </TableRow>
                  ) : (
                    rentalsTable.pageItems.map((rental) => {
                      const tool = fleetState.tools.find((t) => t.id === rental.toolId);
                      const customer = fleetState.customers.find((c) => c.id === rental.customerId);
                      return (
                        <TableRow key={rental.id}>
                          <TableCell className="font-medium">{tool?.name ?? "Tool"}</TableCell>
                          <TableCell>{customer?.displayName ?? "Customer"}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {new Date(rental.dueBackAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}
                          </TableCell>
                          <TableCell className="tabular-nums text-right">
                            {formatInr(rental.dailyRateInr)}/day
                          </TableCell>
                          <TableCell className="tabular-nums text-right">
                            {formatInr(rental.depositInr)}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="capitalize">
                              {rental.status.replace("_", " ")}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            {rental.status === "reserved" ? (
                              <div className="flex justify-end gap-1.5">
                                <Button
                                  size="sm"
                                  onClick={async () => {
                                    const res = await approveReservedToolRecord(rental.id);
                                    if (!res.ok) {
                                      toast.error(res.error.message);
                                      return;
                                    }
                                    toast.success("Tool reservation checked out.");
                                    router.refresh();
                                  }}
                                >
                                  Check out
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={async () => {
                                    const res = await cancelToolRentalRecord(rental.id);
                                    if (!res.ok) {
                                      toast.error(res.error.message);
                                      return;
                                    }
                                    toast.success("Tool rental cancelled.");
                                    router.refresh();
                                  }}
                                  title="Cancel tool reservation"
                                >
                                  <XCircle className="size-4 text-destructive" />
                                </Button>
                              </div>
                            ) : rental.status === "checked_out" || rental.status === "overdue" ? (
                              <Button
                                size="sm"
                                variant="outline"
                                nativeButton={false}
                                render={<Link href="/fleet/tool-rentals" />}
                              >
                                Manage return
                              </Button>
                            ) : (
                              <span className="text-xs text-muted-foreground capitalize">
                                {rental.status.replace("_", " ")}
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </ErpTable>
            <TablePagination controls={rentalsTable} />
          </TabsContent>

          <TabsContent value="audit" className="space-y-3">
            <TableControlsBar
              controls={auditTable}
              placeholder="Search booking #, transition, reason…"
              sortOptions={AUDIT_SORTS}
            />
            <ErpTable>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Booking</TableHead>
                    <TableHead>Transition</TableHead>
                    <TableHead>Audit reason</TableHead>
                    <TableHead>Actor</TableHead>
                    <TableHead>Time</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {auditTable.pageItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-10 text-center text-sm text-muted-foreground">
                        {auditTable.hasActiveFilters
                          ? "No audit records match your search."
                          : "No status history entries yet."}
                      </TableCell>
                    </TableRow>
                  ) : (
                    auditTable.pageItems.map((h) => (
                      <TableRow key={h.id}>
                        <TableCell className="font-mono text-xs font-semibold">
                          {h.bookingNo}
                        </TableCell>
                        <TableCell className="text-xs capitalize">
                          {h.fromStatus ?? "—"} → {h.toStatus}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">{h.reason}</TableCell>
                        <TableCell className="text-xs">{h.actor}</TableCell>
                        <TableCell className="tabular-nums text-xs">
                          {new Date(h.createdAt).toLocaleString("en-IN")}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table></ErpTable>
            <TablePagination controls={auditTable} />
          </TabsContent>
        </Tabs>
      </div>

      {/* Create Booking Dialog — separates operated Field Service vs self-service Tool Rental */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>New Booking</DialogTitle>
            <DialogDescription>
              Choose whether this is an operated field service or a self-service tool rental.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => setCreateKind("service")}
              className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors ${createKind === "service"
                ? "border-primary bg-primary/5"
                : "border-border hover:bg-muted/50"
                }`}
            >
              <Tractor className="size-4 text-primary" />
              <span className="text-sm font-semibold">Field service</span>
              <span className="text-[11px] text-muted-foreground">With operator · tractor / combine</span>
            </button>
            <button
              type="button"
              onClick={() => setCreateKind("tool")}
              className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors ${createKind === "tool"
                ? "border-primary bg-primary/5"
                : "border-border hover:bg-muted/50"
                }`}
            >
              <Wrench className="size-4 text-warning-foreground" />
              <span className="text-sm font-semibold">Tool rental</span>
              <span className="text-[11px] text-muted-foreground">No operator · daily rate + deposit</span>
            </button>
          </div>
          {createKind === "tool" ? (
            <form onSubmit={handleToolRentalSubmit} className="grid gap-4 py-2">
              <div className="grid gap-1.5">
                <Label>Farmer / Customer</Label>
                <Select value={toolCustomerId} onValueChange={(v) => v && setToolCustomerId(v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select farmer">
                      {formOptions.customers.find((c) => c.id === toolCustomerId)?.displayName ?? "Select farmer"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {formOptions.customers.map((customer) => (
                      <SelectItem key={customer.id} value={customer.id}>
                        {customer.displayName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>Tool</Label>
                <Select
                  value={toolId}
                  onValueChange={(v) => {
                    if (!v) return;
                    setToolId(v);
                    const t = fleetState.tools.find((item) => item.id === v);
                    if (t) setToolDepositInr(String(t.defaultDepositInr ?? 0));
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select available tool">
                      {selectedTool
                        ? `${selectedTool.name} (${formatInr(selectedTool.dailyRateInr)}/day · ${selectedTool.qtyAvailable > 0 ? `${selectedTool.qtyAvailable} avail` : "out"})`
                        : "Select available tool"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {fleetState.tools.map((t) => (
                      <SelectItem key={t.id} value={t.id} disabled={t.qtyAvailable <= 0}>
                        {t.name} ({formatInr(t.dailyRateInr)}/day · {t.qtyAvailable > 0 ? `${t.qtyAvailable} avail` : "out"})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <Label htmlFor="tr-start">Start date</Label>
                  <Input
                    id="tr-start"
                    type="date"
                    required
                    value={toolStartDate}
                    onChange={(e) => setToolStartDate(e.target.value)}
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="tr-end">End date (due back)</Label>
                  <Input
                    id="tr-end"
                    type="date"
                    required
                    min={toolStartDate}
                    value={toolEndDate}
                    onChange={(e) => setToolEndDate(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <Label htmlFor="tr-deposit">Refundable deposit (INR)</Label>
                  <Input
                    id="tr-deposit"
                    type="number"
                    min={0}
                    value={toolDepositInr}
                    onChange={(e) => setToolDepositInr(e.target.value)}
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label>Checkout condition</Label>
                  <Select value={toolCondition} onValueChange={(v) => v && setToolCondition(v as ConditionGrade)}>
                    <SelectTrigger>
                      <SelectValue>
                        <span className="capitalize">{toolCondition}</span>
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="excellent">Excellent</SelectItem>
                      <SelectItem value="good">Good</SelectItem>
                      <SelectItem value="fair">Fair</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="tr-notes">Notes (optional)</Label>
                <Textarea
                  id="tr-notes"
                  rows={2}
                  placeholder="Condition notes, accessories handed over"
                  value={toolNotes}
                  onChange={(e) => setToolNotes(e.target.value)}
                />
              </div>
              <div className="rounded-xl border border-border bg-muted/40 p-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    Estimated rent ({rentalDays} {rentalDays === 1 ? "day" : "days"})
                  </span>
                  <span className="font-semibold tabular-nums">{formatInr(estimatedToolRent)}</span>
                </div>
                <div className="mt-1 flex justify-between">
                  <span className="text-muted-foreground">Refundable deposit held</span>
                  <span className="font-semibold tabular-nums">{formatInr(Number(toolDepositInr) || 0)}</span>
                </div>
                <p className="mt-1.5 text-[11px] text-muted-foreground">
                  Late returns are flagged as overdue; late fees and damage fines are deducted from the deposit on return.
                </p>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={toolSubmitting || availableTools.length === 0}>
                  {toolSubmitting ? "Creating…" : "Book tool rental"}
                </Button>
              </DialogFooter>
            </form>
          ) : (
            <form onSubmit={handleCreate} className="grid gap-4 py-2">
              <div className="grid gap-1.5">
                <Label>Farmer</Label>
                <Select
                  value={customerId}
                  onValueChange={(value) => {
                    if (!value) return;
                    setCustomerId(value);
                    const next = formOptions.fields.find((field) => field.customerId === value);
                    setFieldId(next?.id ?? "");
                    if (next) setAreaAcres(String(next.areaAcres));
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select farmer">
                      {formOptions.customers.find((c) => c.id === customerId)?.displayName ?? "Select farmer"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {formOptions.customers.map((customer) => (
                      <SelectItem key={customer.id} value={customer.id}>
                        {customer.displayName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>Field</Label>
                <Select value={fieldId} onValueChange={(value) => value && setFieldId(value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select field">
                      {(() => {
                        const f = formOptions.fields.find((item) => item.id === fieldId);
                        return f ? `${f.label} · ${f.areaAcres} acres` : "Select field";
                      })()}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {formOptions.fields
                      .filter((field) => field.customerId === customerId)
                      .map((field) => (
                        <SelectItem key={field.id} value={field.id}>
                          {field.label} · {field.areaAcres} acres
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label>{quoteMode === "service" ? "Service" : "Fleet"}</Label>
                    <button
                      type="button"
                      className="text-[11px] font-medium text-primary hover:underline"
                      onClick={() => setQuoteMode((m) => (m === "service" ? "fleet" : "service"))}
                    >
                      {quoteMode === "service" ? "Pick specific machine" : "Pick catalogue service"}
                    </button>
                  </div>
                  {quoteMode === "service" ? (
                    <Select value={selectedServiceId} onValueChange={(value) => value && setSelectedServiceId(value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select service">
                          {(() => {
                            const s = formOptions.services.find((item) => item.id === selectedServiceId);
                            return s ? `${s.name} (${formatInr(s.defaultRateInr)}/${s.defaultUnit})` : "Select service";
                          })()}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {formOptions.services.length === 0 ? (
                          <div className="px-2 py-1.5 text-xs text-muted-foreground">
                            No catalogue services configured.
                          </div>
                        ) : (
                          formOptions.services.map((svc) => (
                            <SelectItem key={svc.id} value={svc.id}>
                              {svc.name} · {formatInr(svc.defaultRateInr)}/{svc.defaultUnit}
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Select value={selectedAssetId} onValueChange={(value) => value && setSelectedAssetId(value)}>
                      <SelectTrigger>
                        <SelectValue placeholder={availableMachines.length === 0 ? "No fleet available" : "Select fleet"}>
                          {(() => {
                            const m = availableMachines.find((item) => item.id === selectedAssetId);
                            return m ? `${m.name} (${m.category.replace("_", " ")})` : availableMachines.length === 0 ? "No fleet available" : "Select fleet";
                          })()}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {availableMachines.length === 0 ? (
                          <div className="px-2 py-1.5 text-xs text-muted-foreground">
                            No machines currently available.
                          </div>
                        ) : (
                          availableMachines.map((machine) => (
                            <SelectItem key={machine.id} value={machine.id}>
                              {machine.name} ·{" "}
                              <span className="capitalize text-muted-foreground">
                                {machine.category.replace("_", " ")}
                              </span>
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                  )}
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="bk-area">Quantity</Label>
                  <Input
                    id="bk-area"
                    type="number"
                    min={0.1}
                    step="0.1"
                    value={areaAcres}
                    onChange={(e) => setAreaAcres(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="grid gap-1.5">
                  <Label>Channel</Label>
                  <Select value={channel} onValueChange={(v) => v && setChannel(v as "phone" | "whatsapp" | "walk_in")}>
                    <SelectTrigger>
                      <SelectValue>
                        {channel === "walk_in" ? "Walk-in" : channel === "whatsapp" ? "WhatsApp" : "Phone"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="phone">Phone</SelectItem>
                      <SelectItem value="whatsapp">WhatsApp</SelectItem>
                      <SelectItem value="walk_in">Walk-in</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="bk-date">Preferred date</Label>
                  <Input
                    id="bk-date"
                    type="date"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label>Window</Label>
                  <Select value={preferredTimeWindow} onValueChange={(v) => v && setPreferredTimeWindow(v)}>
                    <SelectTrigger>
                      <SelectValue>
                        <span className="capitalize">{preferredTimeWindow}</span>
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="morning">Morning</SelectItem>
                      <SelectItem value="afternoon">Afternoon</SelectItem>
                      <SelectItem value="evening">Evening</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="bk-notes">Notes (optional)</Label>
                <Textarea
                  id="bk-notes"
                  rows={2}
                  placeholder="Access instructions, gate notes, or special requests"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Create quote</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Audited Queue Reorder Dialog */}
      <Dialog open={!!reorderTarget} onOpenChange={(open) => !open && setReorderTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reorder Queue ({reorderTarget?.bookingNo})</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleReorder} className="grid gap-4 py-2">
            <div className="grid gap-1.5">
              <Label htmlFor="rq-pos">New queue position</Label>
              <Input
                id="rq-pos"
                type="number"
                min={1}
                max={queuedSeedDrills.length}
                value={newPos}
                onChange={(e) => setNewPos(e.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="rq-reason">Mandatory audit reason</Label>
              <Textarea
                id="rq-reason"
                rows={2}
                placeholder="e.g. Neighboring field batch consolidation approved by manager"
                value={auditReason}
                onChange={(e) => setAuditReason(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setReorderTarget(null)}>
                Cancel
              </Button>
              <Button type="submit">Save with audit</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <HindiConfirmationPreview
        open={!!previewConf}
        onOpenChange={(open) => !open && setPreviewConf(null)}
        confirmation={previewConf}
      />
    </div>
  );
}
