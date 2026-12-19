"use client";

import * as React from "react";
import {
  ArrowUpDown,
  CheckCircle2,
  ListOrdered,
  MessageSquareText,
  Plus,
} from "lucide-react";

import { MetricCard } from "@/components/erp/metric-card";
import { PageHeader } from "@/components/erp/page-header";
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
import { useOrchestration } from "@/features/orchestration/orchestration-store";
import { formatInr } from "@/lib/domain/fleet";
import {
  compareQueueOrder,
  SERVICE_RATE_CARD,
  type BookingConfirmationEntry,
  type BookingRecord,
  type ServiceKind,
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

export default function BookingsPage() {
  const { state, createBooking, confirmBooking, enqueueBooking, reorderQueue } =
    useOrchestration();
  const [createOpen, setCreateOpen] = React.useState(false);
  const [reorderTarget, setReorderTarget] = React.useState<BookingRecord | null>(null);
  const [newPos, setNewPos] = React.useState("1");
  const [auditReason, setAuditReason] = React.useState("");
  const [previewConf, setPreviewConf] = React.useState<BookingConfirmationEntry | null>(null);

  // Create form state
  const [customerName, setCustomerName] = React.useState("Harish Verma");
  const [villageId, setVillageId] = React.useState(state.villages[0]?.id ?? "v1");
  const [fieldLabel, setFieldLabel] = React.useState("West plot");
  const [areaAcres, setAreaAcres] = React.useState("5");
  const [serviceCode, setServiceCode] = React.useState<ServiceKind>("SEED_DRILL");
  const [groupDiscountBps, setGroupDiscountBps] = React.useState("0");

  const queuedSeedDrills = state.bookings
    .filter((b) => b.status === "queued" && b.serviceCode === "SEED_DRILL")
    .sort(compareQueueOrder);

  const confirmedCount = state.bookings.filter((b) => b.status === "confirmed").length;
  const scheduledCount = state.bookings.filter((b) => b.status === "scheduled").length;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = createBooking({
      customerId: `cust-${Date.now()}`,
      customerName,
      farmerGroupLabel: Number(groupDiscountBps) > 0 ? "Co-op Group Agreement" : undefined,
      groupDiscountBps: Number(groupDiscountBps) || 0,
      villageId,
      fieldLabel,
      areaAcres: Number(areaAcres) || 1,
      serviceCode,
      season: "Kharif 2026",
    });
    if (ok) {
      setCreateOpen(false);
      setCustomerName("");
    }
  };

  const handleReorder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reorderTarget) return;
    const ok = reorderQueue({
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
      <PageHeader
        title="Bookings"
        description="Bookings lifecycle with group pricing quotes, Hindi confirmation logging, transparent FIFO queues, and audited queue reordering."
        crumbs={[
          { label: "Operations", href: "/overview" },
          { label: "Customers & demand" },
          { label: "Bookings" },
        ]}
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="mr-1.5 size-4" />
            New booking quote
          </Button>
        }
      />

      <div className="flex-1 space-y-6 p-4 md:p-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard label="Total bookings" value={String(state.bookings.length)} hint="Kharif 2026" />
          <MetricCard
            label="Seed drill queue"
            value={String(queuedSeedDrills.length)}
            hint="Transparent FIFO ordering"
          />
          <MetricCard
            label="Confirmed (unscheduled)"
            value={String(confirmedCount)}
            hint="Ready to enqueue or allocate"
          />
          <MetricCard label="Scheduled" value={String(scheduledCount)} hint="On dispatch board" />
        </div>

        <Tabs defaultValue="queue" className="space-y-4">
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
            <div className="overflow-x-auto rounded-lg border bg-card">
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
              </Table>
            </div>
          </TabsContent>

          <TabsContent value="all">
            <div className="overflow-x-auto rounded-lg border bg-card">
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
              </Table>
            </div>
          </TabsContent>

          <TabsContent value="audit">
            <div className="overflow-x-auto rounded-lg border bg-card">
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
              </Table>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Create Booking Quote Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>New Booking Quote</DialogTitle>
            <DialogDescription>
              Create a booking from a service request with rate card + optional group pricing.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="grid gap-4 py-2">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="bk-name">Farmer / customer</Label>
                <Input
                  id="bk-name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  required
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="bk-service">Service</Label>
                <Select
                  value={serviceCode}
                  onValueChange={(v) => v && setServiceCode(v as ServiceKind)}
                >
                  <SelectTrigger id="bk-service">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(SERVICE_RATE_CARD).map(([code, svc]) => (
                      <SelectItem key={code} value={code}>
                        {svc.name} ({formatInr(svc.baseRateInr)}/{svc.unit})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="grid gap-1.5">
                <Label htmlFor="bk-village">Village</Label>
                <Select value={villageId} onValueChange={(v) => v && setVillageId(v)}>
                  <SelectTrigger id="bk-village">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {state.villages.map((v) => (
                      <SelectItem key={v.id} value={v.id}>
                        {v.name} ({v.travelMinutesFromYard}m)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="bk-field">Field label</Label>
                <Input
                  id="bk-field"
                  value={fieldLabel}
                  onChange={(e) => setFieldLabel(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="bk-area">Acres</Label>
                <Input
                  id="bk-area"
                  type="number"
                  min={0.5}
                  step="0.5"
                  value={areaAcres}
                  onChange={(e) => setAreaAcres(e.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="bk-disc">Group pricing discount (bps; 500 = 5%)</Label>
              <Input
                id="bk-disc"
                type="number"
                min={0}
                max={3000}
                step={100}
                value={groupDiscountBps}
                onChange={(e) => setGroupDiscountBps(e.target.value)}
              />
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
            <DialogDescription>
              Fair queue rule: no secret skips. Every reorder writes an immutable audit entry.
            </DialogDescription>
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
