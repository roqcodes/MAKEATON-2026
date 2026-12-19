"use client";


import { ErpTable } from "@/components/erp/erp-table";
import * as React from "react";
import {
  ArrowUpDown,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  ListOrdered,
  MessageSquareText,
  Plus,
} from "lucide-react";

import { PageHeader } from "@/components/erp/page-header";
import { Stat, StatStrip } from "@/components/erp/stat";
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
import type { BookingFormOptions } from "@/lib/services/bookings";
import { formatInr } from "@/lib/domain/fleet";
import {
  compareQueueOrder,
  type BookingConfirmationEntry,
  type BookingRecord,
} from "@/lib/domain/orchestration";
import type { BookingStatus } from "@/lib/domain/status";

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

export function DispatchBookings({
  embedded = false,
  options,
}: {
  embedded?: boolean;
  options?: BookingFormOptions;
}) {
  const router = useRouter();
  const { state, confirmBooking, enqueueBooking, reorderQueue } = useOrchestration();
  const formOptions = options ?? { customers: [], fields: [], services: [] };
  const [createOpen, setCreateOpen] = React.useState(false);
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
  const [serviceId, setServiceId] = React.useState(formOptions.services[0]?.id ?? "");

  const queuedSeedDrills = state.bookings
    .filter((b) => b.status === "queued" && b.serviceCode === "SEED_DRILL")
    .sort(compareQueueOrder);

  const confirmedCount = state.bookings.filter((b) => b.status === "confirmed").length;
  const scheduledCount = state.bookings.filter((b) => b.status === "scheduled").length;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const field = formOptions.fields.find((item) => item.id === fieldId);
    const service = formOptions.services.find((item) => item.id === serviceId);
    if (!customerId || !field || !service) {
      toast.error("Choose a saved farmer, one of their fields, and a catalogue service.");
      return;
    }
    const result = await createRecordedBookingAction({
      customerId,
      fieldId: field.id,
      serviceCatalogItemId: service.id,
      estimatedQuantity: Number(areaAcres) || field.areaAcres,
      channel: "phone",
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
    const ok = await reorderQueue({
      bookingId: reorderTarget.id,
      newPosition: Number(newPos) || 1,
      reason: auditReason,
    });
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
            <TabsTrigger value="all">All bookings ({state.bookings.length})</TabsTrigger>
            <TabsTrigger value="audit">
              Audit & confirmations ({state.statusHistory.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="queue">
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
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table></ErpTable>
          </TabsContent>

          <TabsContent value="all">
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
                  {state.bookings.map((b) => {
                    const conf = getLatestConfirmation(b.id);
                    return (
                      <TableRow key={b.id}>
                        <TableCell className="font-mono text-xs font-semibold">
                          {b.bookingNo}
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{b.customerName}</div>
                          {b.farmerGroupLabel ? (
                            <div className="text-[11px] text-success">{b.farmerGroupLabel}</div>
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
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table></ErpTable>
          </TabsContent>

          <TabsContent value="audit">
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
                  {state.statusHistory.map((h) => (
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
                  ))}
                </TableBody>
              </Table></ErpTable>
          </TabsContent>
        </Tabs>
      </div>

      {/* Create Booking Quote Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>New Booking Quote</DialogTitle>
          </DialogHeader>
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
                  <SelectValue placeholder="Select farmer" />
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
                  <SelectValue placeholder="Select field" />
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
                <Label>Service</Label>
                <Select value={serviceId} onValueChange={(value) => value && setServiceId(value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select service" />
                  </SelectTrigger>
                  <SelectContent>
                    {formOptions.services.map((service) => (
                      <SelectItem key={service.id} value={service.id}>
                        {service.name} ({formatInr(service.defaultRateInr)}/{service.defaultUnit})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Create quote</Button>
            </DialogFooter>
          </form>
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
                placeholder="e.g. Neighboring field batch consolidation approved by dispatcher"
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
