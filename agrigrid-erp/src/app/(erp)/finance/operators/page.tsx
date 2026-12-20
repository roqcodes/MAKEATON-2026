"use client";

import * as React from "react";
import { ErpTable } from "@/components/erp/erp-table";
import { CheckCircle2, Clock, Pencil, Wallet } from "lucide-react";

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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  TableControlsBar,
  TablePagination,
  useTableControls,
  type FilterOption,
  type SortOption,
} from "@/components/erp/table-controls";
import { useFinance } from "@/features/finance/finance-store";
import { formatPaise, type OperatorPayoutBatch, type OperatorTimeEntry } from "@/lib/domain/finance";

const ENTRY_FILTERS: FilterOption[] = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "paid", label: "Paid" },
];

const ENTRY_SORTS: SortOption<OperatorTimeEntry>[] = [
  { value: "date", label: "Date", compare: (a, b) => a.workedOn.localeCompare(b.workedOn) },
  { value: "operator", label: "Operator", compare: (a, b) => a.operatorName.localeCompare(b.operatorName) },
  { value: "hours", label: "Hours", compare: (a, b) => a.hoursHundredths - b.hoursHundredths },
  { value: "total", label: "Total", compare: (a, b) => a.totalPaise - b.totalPaise },
];

const PAYOUT_SORTS: SortOption<OperatorPayoutBatch>[] = [
  { value: "date", label: "Paid date", compare: (a, b) => a.paidAt.localeCompare(b.paidAt) },
  { value: "operator", label: "Operator", compare: (a, b) => a.operatorName.localeCompare(b.operatorName) },
  { value: "amount", label: "Amount", compare: (a, b) => a.amountPaise - b.amountPaise },
];

export default function OperatorCompensationPage() {
  const { state, approveTimeEntry, updateTimeEntryHours, createOperatorPayout } = useFinance();
  const entryTable = useTableControls({
    items: state.timeEntries,
    searchText: (t) => `${t.operatorName} ${t.workOrderRef} ${t.status}`,
    filterValue: (t) => t.status,
    sortOptions: ENTRY_SORTS,
    defaultSort: "date",
  });
  const payoutTable = useTableControls({
    items: state.payouts,
    searchText: (p) => `${p.batchRef} ${p.operatorName} ${p.method}`,
    sortOptions: PAYOUT_SORTS,
    defaultSort: "date",
  });
  const [editingEntry, setEditingEntry] = React.useState<OperatorTimeEntry | null>(null);
  const [editHoursVal, setEditHoursVal] = React.useState("");
  const [savingHours, setSavingHours] = React.useState(false);

  const openEditHours = (entry: OperatorTimeEntry) => {
    setEditingEntry(entry);
    setEditHoursVal(String(entry.hoursHundredths / 100));
  };

  const approvedOperators = Array.from(
    new Set(state.timeEntries.filter((t) => t.status === "approved").map((t) => t.operatorName)),
  );

  const pendingTotal = state.timeEntries
    .filter((t) => t.status === "pending")
    .reduce((sum, t) => sum + t.totalPaise, 0);
  const approvedTotal = state.timeEntries
    .filter((t) => t.status === "approved")
    .reduce((sum, t) => sum + t.totalPaise, 0);
  const paidTotal = state.payouts.reduce((sum, p) => sum + p.amountPaise, 0);

  const previewTotalPaise = editingEntry
    ? Math.round(Math.max(Number(editHoursVal) || 0, 0) * editingEntry.ratePaisePerHour)
    : 0;

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Operator compensation"
        description="Review or adjust operator working hours from completed work orders, approve entries, and generate payout batches."
        crumbs={[{ label: "Finance" }, { label: "Operator compensation" }]}
      />

      <div className="erp-page-body">
        <StatStrip>
          <Stat compact icon={Clock} tone="warning" label="Pending approval" value={formatPaise(pendingTotal)} />
          <Stat compact icon={CheckCircle2} tone="info" label="Approved (unpaid)" value={formatPaise(approvedTotal)} />
          <Stat compact icon={Wallet} tone="success" label="Paid out" value={formatPaise(paidTotal)} />
        </StatStrip>

        {approvedOperators.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/30 p-3 text-xs">
            <span className="font-medium text-muted-foreground">Ready for payout:</span>
            {approvedOperators.map((name) => (
              <Button key={name} size="sm" variant="outline" onClick={() => createOperatorPayout(name)}>
                <Wallet className="mr-1.5 size-3.5" />
                Pay {name}
              </Button>
            ))}
          </div>
        ) : null}

        <Tabs defaultValue="entries" className="space-y-4">
          <TabsList>
            <TabsTrigger value="entries">Time entries ({state.timeEntries.length})</TabsTrigger>
            <TabsTrigger value="payouts">Payout batches ({state.payouts.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="entries" className="space-y-3">
            <TableControlsBar
              controls={entryTable}
              placeholder="Search operator, work order…"
              filterLabel="Status"
              filterOptions={ENTRY_FILTERS}
              sortOptions={ENTRY_SORTS}
            />
            <ErpTable>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Operator</TableHead>
                    <TableHead>Work order</TableHead>
                    <TableHead className="text-right">Hours</TableHead>
                    <TableHead className="text-right">Rate/hr</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {entryTable.pageItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="py-10 text-center text-sm text-muted-foreground">
                        {entryTable.hasActiveFilters
                          ? "No time entries match your search or filter."
                          : "No operator time entries yet. Entries are created automatically when assigned work orders are completed."}
                      </TableCell>
                    </TableRow>
                  ) : (
                    entryTable.pageItems.map((te) => (
                      <TableRow key={te.id}>
                        <TableCell className="font-medium">{te.operatorName}</TableCell>
                        <TableCell className="font-mono text-xs">{te.workOrderRef}</TableCell>
                        <TableCell className="tabular-nums text-right">{te.hoursHundredths / 100} h</TableCell>
                        <TableCell className="tabular-nums text-right">{formatPaise(te.ratePaisePerHour)}</TableCell>
                        <TableCell className="tabular-nums text-right font-semibold">{formatPaise(te.totalPaise)}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize">{te.status}</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {te.status === "pending" ? (
                            <div className="flex justify-end gap-1.5">
                              <Button size="sm" variant="outline" onClick={() => openEditHours(te)}>
                                <Pencil className="mr-1.5 size-3.5" />
                                Edit
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => approveTimeEntry(te.id)}>
                                <CheckCircle2 className="mr-1.5 size-3.5" />
                                Approve
                              </Button>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground capitalize">{te.status}</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </ErpTable>
            <TablePagination controls={entryTable} />
          </TabsContent>

          <TabsContent value="payouts" className="space-y-3">
            <TableControlsBar
              controls={payoutTable}
              placeholder="Search batch ref, operator, method…"
              sortOptions={PAYOUT_SORTS}
            />
            <ErpTable>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Batch ref</TableHead>
                    <TableHead>Operator</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Paid at</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payoutTable.pageItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-10 text-center text-sm text-muted-foreground">
                        {payoutTable.hasActiveFilters
                          ? "No payouts match your search."
                          : "No payout batches generated yet. Approve time entries above to pay operators."}
                      </TableCell>
                    </TableRow>
                  ) : (
                    payoutTable.pageItems.map((po) => (
                      <TableRow key={po.id}>
                        <TableCell className="font-mono text-xs font-semibold">{po.batchRef}</TableCell>
                        <TableCell className="font-medium">{po.operatorName}</TableCell>
                        <TableCell><Badge variant="outline" className="uppercase">{po.method}</Badge></TableCell>
                        <TableCell className="tabular-nums text-right font-semibold text-success">{formatPaise(po.amountPaise)}</TableCell>
                        <TableCell className="tabular-nums text-xs text-muted-foreground">{new Date(po.paidAt).toLocaleDateString("en-IN")}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </ErpTable>
            <TablePagination controls={payoutTable} />
          </TabsContent>
        </Tabs>
      </div>

      <Dialog
        open={!!editingEntry}
        onOpenChange={(open) => !open && !savingHours && setEditingEntry(null)}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Edit operator hours</DialogTitle>
            <DialogDescription>
              {editingEntry
                ? `${editingEntry.operatorName} · ${editingEntry.workOrderRef} (${formatPaise(editingEntry.ratePaisePerHour)}/hr)`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4 py-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!editingEntry) return;
              const hours = Number(editHoursVal);
              if (!Number.isFinite(hours) || hours < 0) return;
              setSavingHours(true);
              const ok = await updateTimeEntryHours(editingEntry.id, hours);
              setSavingHours(false);
              if (ok) setEditingEntry(null);
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="edit-op-hours">Working hours</Label>
              <Input
                id="edit-op-hours"
                type="number"
                min="0"
                step="0.25"
                value={editHoursVal}
                onChange={(e) => setEditHoursVal(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Updated total: <strong className="tabular-nums text-foreground">{formatPaise(previewTotalPaise)}</strong>
              </p>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={savingHours}
                onClick={() => setEditingEntry(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  savingHours ||
                  editHoursVal.trim() === "" ||
                  Number(editHoursVal) < 0 ||
                  Number.isNaN(Number(editHoursVal))
                }
              >
                {savingHours ? "Saving…" : "Save hours"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
