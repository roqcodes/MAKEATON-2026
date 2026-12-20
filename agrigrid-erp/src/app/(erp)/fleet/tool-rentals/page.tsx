"use client";

import Image from "next/image";
import { ErpTable } from "@/components/erp/erp-table";
import * as React from "react";
import { Camera, CheckCircle2, ClockAlert, PackagePlus, Undo2, XCircle } from "lucide-react";

import { ConditionPhotoField } from "@/components/erp/condition-photo-field";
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
import { Textarea } from "@/components/ui/textarea";
import { ConditionReportForm } from "@/features/fleet/components/condition-report-form";
import { FleetPageShell } from "@/features/fleet/components/fleet-page-shell";
import { FleetPanel } from "@/features/fleet/components/fleet-panel";
import { ToolCheckoutWizard } from "@/features/fleet/components/tool-checkout-wizard";
import { useFleet } from "@/features/fleet/fleet-store";
import { formatHeldDeposits } from "@/features/fleet/lib/fleet-metrics";
import { formatInr, type ConditionReport, type ToolRental } from "@/lib/domain/fleet";
import { conditionGrades, type ConditionGrade, type ToolRentalStatus } from "@/lib/domain/status";

const rentalBadgeStyles: Record<ToolRentalStatus, string> = {
  reserved: "bg-info/15 text-info border-info/30",
  checked_out: "bg-primary/10 text-primary border-primary/20",
  overdue: "bg-destructive/10 text-destructive border-destructive/30",
  returned: "bg-success/15 text-success border-success/30",
  lost: "bg-destructive/20 text-destructive border-destructive/40",
  cancelled: "bg-muted text-muted-foreground",
};

const RENTAL_STATUS_FILTERS: FilterOption[] = [
  { value: "reserved", label: "Reserved" },
  { value: "checked_out", label: "Checked out" },
  { value: "overdue", label: "Overdue" },
  { value: "returned", label: "Returned" },
  { value: "lost", label: "Lost" },
  { value: "cancelled", label: "Cancelled" },
];

const RENTAL_SORTS: SortOption<ToolRental>[] = [
  { value: "due", label: "Due date", compare: (a, b) => a.dueBackAt.localeCompare(b.dueBackAt) },
  { value: "rentalNo", label: "Rental #", compare: (a, b) => a.rentalNo.localeCompare(b.rentalNo) },
  { value: "deposit", label: "Deposit", compare: (a, b) => a.depositInr - b.depositInr },
];

export default function ToolRentalsPage() {
  const { state, checkoutTool, approveReservedTool, cancelToolRental, returnTool, runOverdueCheck } =
    useFleet();
  const rentalsTable = useTableControls({
    items: state.toolRentals,
    searchText: (r) => {
      const tool = state.tools.find((t) => t.id === r.toolId)?.name ?? "";
      const cust = state.customers.find((c) => c.id === r.customerId)?.displayName ?? "";
      return `${r.rentalNo} ${tool} ${cust} ${r.status}`;
    },
    filterValue: (r) => r.status,
    sortOptions: RENTAL_SORTS,
    defaultSort: "due",
  });
  const [checkoutOpen, setCheckoutOpen] = React.useState(false);
  const [returnTarget, setReturnTarget] = React.useState<ToolRental | null>(null);
  const [approveTarget, setApproveTarget] = React.useState<ToolRental | null>(null);
  const [approveGrade, setApproveGrade] = React.useState<ConditionGrade>("good");
  const [approveNotes, setApproveNotes] = React.useState("");
  const [approvePhoto, setApprovePhoto] = React.useState<string | undefined>(undefined);
  const [approving, setApproving] = React.useState(false);
  const [proofTarget, setProofTarget] = React.useState<ToolRental | null>(null);

  const reservedCount = state.toolRentals.filter((r) => r.status === "reserved").length;
  const activeCount = state.toolRentals.filter((r) => r.status === "checked_out").length;
  const overdueCount = state.toolRentals.filter((r) => r.status === "overdue").length;
  const heldDepositTotal = state.deposits
    .filter((d) => d.status === "held" || d.status === "pending_settlement")
    .reduce((sum, d) => sum + d.amountInr, 0);

  const getToolName = (id: string) => state.tools.find((t) => t.id === id)?.name ?? id;
  const getCustomerName = (id: string) =>
    state.customers.find((c) => c.id === id)?.displayName ?? id;
  const getDeposit = (rentalId: string) =>
    state.deposits.find((d) => d.toolRentalId === rentalId);
  const getReport = (rentalId: string, phase: "checkout" | "return"): ConditionReport | undefined =>
    state.conditionReports
      .filter((c) => c.toolRentalId === rentalId && c.phase === phase)
      .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))[0];

  const openApprove = (rental: ToolRental) => {
    setApproveTarget(rental);
    setApproveGrade("good");
    setApproveNotes("");
    setApprovePhoto(undefined);
  };

  const proofCheckout = proofTarget ? getReport(proofTarget.id, "checkout") : undefined;
  const proofReturn = proofTarget ? getReport(proofTarget.id, "return") : undefined;

  return (
    <FleetPageShell
      title="Tool rentals"
      actions={
        <>
          <Button variant="outline" onClick={() => runOverdueCheck()}>
            <ClockAlert className="mr-1.5 size-4" />
            Overdue check
          </Button>
          <Button variant="harvest" onClick={() => setCheckoutOpen(true)}>
            <PackagePlus className="mr-1.5 size-4" />
            Checkout
          </Button>
        </>
      }
    >
      <StatStrip>
        <Stat
          compact
          label="Reserved requests"
          value={String(reservedCount)}
          tone={reservedCount > 0 ? "info" : "default"}
        />
        <Stat compact label="Active checkouts" value={String(activeCount)} />
        <Stat
          compact
          label="Overdue"
          value={String(overdueCount)}
          tone={overdueCount > 0 ? "danger" : "success"}
        />
        <Stat
          compact
          label="Deposits held"
          value={formatHeldDeposits(heldDepositTotal)}
          tone="warning"
        />
      </StatStrip>

      <div className="space-y-3">
        <TableControlsBar
          controls={rentalsTable}
          placeholder="Search rental #, customer, tool…"
          filterLabel="Status"
          filterOptions={RENTAL_STATUS_FILTERS}
          sortOptions={RENTAL_SORTS}
        />
        <FleetPanel title="Open and closed rentals" flushBody>
          <ErpTable>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rental #</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Tool</TableHead>
                  <TableHead>Due date</TableHead>
                  <TableHead className="text-right">Deposit</TableHead>
                  <TableHead>Deposit status</TableHead>
                  <TableHead>Proof photos</TableHead>
                  <TableHead>Rental status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rentalsTable.pageItems.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="py-10 text-center text-sm text-muted-foreground">
                      {rentalsTable.hasActiveFilters
                        ? "No tool rentals match your search or filter."
                        : "No tool rentals yet."}
                    </TableCell>
                  </TableRow>
                ) : (
                  rentalsTable.pageItems.map((r) => {
                    const dep = getDeposit(r.id);
                    const outReport = getReport(r.id, "checkout");
                    const inReport = getReport(r.id, "return");
                    const hasPhotos = Boolean(outReport?.photoUrl || inReport?.photoUrl);
                    return (
                      <TableRow key={r.id}>
                        <TableCell className="font-mono text-xs font-medium">{r.rentalNo}</TableCell>
                        <TableCell>{getCustomerName(r.customerId)}</TableCell>
                        <TableCell>{getToolName(r.toolId)}</TableCell>
                        <TableCell className="tabular-nums text-xs">
                          {new Date(r.dueBackAt).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </TableCell>
                        <TableCell className="tabular-nums text-right font-medium">
                          {formatInr(r.depositInr)}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-0.5 text-xs">
                            <span className="capitalize">{(dep?.status ?? "held").replace("_", " ")}</span>
                            {dep && dep.deductedInr > 0 ? (
                              <span className="text-destructive">
                                Deduct: {formatInr(dep.deductedInr)}
                                {dep.customerBalanceDueInr > 0
                                  ? ` (due ${formatInr(dep.customerBalanceDueInr)})`
                                  : ""}
                              </span>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell>
                          {hasPhotos ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="h-8 gap-1.5 px-2 text-xs"
                              onClick={() => setProofTarget(r)}
                            >
                              <Camera className="size-3.5 text-primary" />
                              {[outReport?.photoUrl ? "Out" : null, inReport?.photoUrl ? "In" : null]
                                .filter(Boolean)
                                .join(" / ")}
                            </Button>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={`capitalize ${rentalBadgeStyles[r.status]}`}
                          >
                            {r.status.replace("_", " ")}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {r.status === "reserved" ? (
                            <div className="flex justify-end gap-1.5">
                              <Button
                                size="sm"
                                variant="default"
                                onClick={() => openApprove(r)}
                              >
                                <CheckCircle2 className="mr-1.5 size-3.5" />
                                Check out
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                aria-label="Cancel reservation"
                                onClick={() => cancelToolRental(r.id)}
                              >
                                <XCircle className="size-4 text-destructive" />
                              </Button>
                            </div>
                          ) : r.status === "checked_out" || r.status === "overdue" ? (
                            <Button size="sm" variant="outline" onClick={() => setReturnTarget(r)}>
                              <Undo2 className="mr-1.5 size-3.5" />
                              Return
                            </Button>
                          ) : (
                            <span className="text-xs text-muted-foreground capitalize">
                              {r.status.replace("_", " ")}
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
        </FleetPanel>
        <TablePagination controls={rentalsTable} />
      </div>

      <ToolCheckoutWizard
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        customers={state.customers}
        tools={state.tools}
        onSubmit={checkoutTool}
      />

      <ConditionReportForm
        open={!!returnTarget}
        onOpenChange={(open) => !open && setReturnTarget(null)}
        rental={returnTarget}
        toolName={returnTarget ? getToolName(returnTarget.toolId) : ""}
        checkoutReport={returnTarget ? getReport(returnTarget.id, "checkout") : undefined}
        onSubmit={returnTool}
      />

      {/* Mobile-friendly Checkout Proof Dialog for reserved mobile requests */}
      <Dialog
        open={!!approveTarget}
        onOpenChange={(open) => !open && !approving && setApproveTarget(null)}
      >
        <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Check out {approveTarget ? getToolName(approveTarget.toolId) : "tool"}</DialogTitle>
            <DialogDescription>
              {approveTarget
                ? `Handover to ${getCustomerName(approveTarget.customerId)}. Deposit: ${formatInr(approveTarget.depositInr)}.`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <form
            className="grid gap-4 py-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!approveTarget) return;
              setApproving(true);
              const ok = await approveReservedTool(approveTarget.id, {
                conditionGrade: approveGrade,
                notes: approveNotes,
                photoDataUrl: approvePhoto,
              });
              setApproving(false);
              if (ok) setApproveTarget(null);
            }}
          >
            <div className="grid gap-1.5">
              <Label htmlFor="approve-grade">Condition out</Label>
              <Select
                value={approveGrade}
                onValueChange={(v) => v && setApproveGrade(v as ConditionGrade)}
              >
                <SelectTrigger id="approve-grade">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {conditionGrades.map((g) => (
                    <SelectItem key={g} value={g} className="capitalize">
                      {g}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="approve-notes">Inspection notes</Label>
              <Textarea
                id="approve-notes"
                rows={2}
                placeholder="e.g. All accessories intact, tank clean."
                value={approveNotes}
                onChange={(e) => setApproveNotes(e.target.value)}
              />
            </div>
            <ConditionPhotoField
              label="Checkout photo (condition proof)"
              hint="Snap the tool before handover as proof in case of damage on return."
              value={approvePhoto}
              onChange={setApprovePhoto}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={approving}
                onClick={() => setApproveTarget(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={approving}>
                {approving ? "Checking out…" : "Confirm checkout"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Before / After Proof Photos Comparison Dialog */}
      <Dialog open={!!proofTarget} onOpenChange={(open) => !open && setProofTarget(null)}>
        <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Condition proof · {proofTarget ? getToolName(proofTarget.toolId) : ""}
            </DialogTitle>
            <DialogDescription>
              {proofTarget
                ? `${proofTarget.rentalNo} · ${getCustomerName(proofTarget.customerId)}`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2 sm:grid-cols-2">
            <div className="space-y-2 rounded-xl border p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Checkout (before)
                </span>
                {proofCheckout ? (
                  <Badge variant="outline" className="capitalize text-[10px]">
                    {proofCheckout.conditionGrade}
                  </Badge>
                ) : null}
              </div>
              {proofCheckout?.photoUrl ? (
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-muted">
                  <Image
                    src={proofCheckout.photoUrl}
                    alt="Tool at checkout"
                    fill
                    className="object-cover"
                    unoptimized
                  />
                </div>
              ) : (
                <div className="flex aspect-[4/3] items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground">
                  No checkout photo
                </div>
              )}
              {proofCheckout?.notes ? (
                <p className="text-xs text-muted-foreground">{proofCheckout.notes}</p>
              ) : null}
            </div>

            <div className="space-y-2 rounded-xl border p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Return (after)
                </span>
                {proofReturn ? (
                  <Badge variant="outline" className="capitalize text-[10px]">
                    {proofReturn.conditionGrade}
                  </Badge>
                ) : null}
              </div>
              {proofReturn?.photoUrl ? (
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-muted">
                  <Image
                    src={proofReturn.photoUrl}
                    alt="Tool at return"
                    fill
                    className="object-cover"
                    unoptimized
                  />
                </div>
              ) : (
                <div className="flex aspect-[4/3] items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground">
                  No return photo yet
                </div>
              )}
              {proofReturn?.notes ? (
                <p className="text-xs text-muted-foreground">{proofReturn.notes}</p>
              ) : null}
              {proofReturn && proofReturn.damageDeductionInr > 0 ? (
                <p className="text-xs font-medium text-destructive">
                  Deduction: {formatInr(proofReturn.damageDeductionInr)}
                </p>
              ) : null}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setProofTarget(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </FleetPageShell>
  );
}