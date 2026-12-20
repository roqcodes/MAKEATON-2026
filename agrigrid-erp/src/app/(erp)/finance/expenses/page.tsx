"use client";

import { ErpTable } from "@/components/erp/erp-table";
import * as React from "react";
import { Fuel, Plus, Receipt, Wrench } from "lucide-react";

import { PageHeader } from "@/components/erp/page-header";
import { Stat, StatStrip } from "@/components/erp/stat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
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
import {
  TableControlsBar,
  TablePagination,
  useTableControls,
  type FilterOption,
  type SortOption,
} from "@/components/erp/table-controls";
import { useFinance } from "@/features/finance/finance-store";
import { useWorkspace } from "@/features/workspace/workspace-context";
import { formatPaise, type ExpenseRecord } from "@/lib/domain/finance";

const EXPENSE_FILTERS: FilterOption[] = [
  { value: "fuel", label: "Fuel" },
  { value: "repair", label: "Repair" },
  { value: "spares", label: "Spares" },
  { value: "transport", label: "Transport" },
  { value: "other", label: "Other" },
];

const EXPENSE_SORTS: SortOption<ExpenseRecord>[] = [
  { value: "date", label: "Date", compare: (a, b) => a.incurredAt.localeCompare(b.incurredAt) },
  { value: "amount", label: "Amount", compare: (a, b) => a.amountPaise - b.amountPaise },
  { value: "category", label: "Category", compare: (a, b) => a.category.localeCompare(b.category) },
  { value: "machine", label: "Machine", compare: (a, b) => (a.machineName ?? "").localeCompare(b.machineName ?? "") },
];

const CATEGORY_LABELS = {
  fuel: "Fuel",
  repair: "Repair",
  spares: "Spares",
  transport: "Transport",
  other: "Other",
} as const;

export default function ExpensesPage() {
  const { state, addExpense } = useFinance();
  const expTable = useTableControls({
    items: state.expenses,
    searchText: (e) => `${e.category} ${e.machineName ?? ""} ${e.workOrderRef ?? ""} ${e.notes}`,
    filterValue: (e) => e.category,
    sortOptions: EXPENSE_SORTS,
    defaultSort: "date",
  });
  const machines = useWorkspace().fleet.machines;
  const [open, setOpen] = React.useState(false);
  const [category, setCategory] = React.useState<"fuel" | "repair" | "spares" | "transport" | "other">("fuel");
  const [assetId, setAssetId] = React.useState("none");
  const [liters, setLiters] = React.useState("25");
  const [amountInr, setAmountInr] = React.useState("2375");
  const [notes, setNotes] = React.useState("");

  const fuelTotal = state.expenses
    .filter((e) => e.category === "fuel")
    .reduce((sum, e) => sum + e.amountPaise, 0);
  const nonFuelTotal = state.expenses
    .filter((e) => e.category !== "fuel")
    .reduce((sum, e) => sum + e.amountPaise, 0);

  const selectedMachine = machines.find((m) => m.id === assetId);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await addExpense({
      category,
      assetId: assetId === "none" ? undefined : assetId,
      machineName: selectedMachine?.name,
      amountInr: Number(amountInr) || 0,
      liters: category === "fuel" ? Number(liters) || 0 : undefined,
      notes,
    });
    if (ok) {
      setOpen(false);
      setNotes("");
    }
  };

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Expenses & fuel"
        description="Operational expenses plus diesel and maintenance rollups by machine and work order."
        crumbs={[{ label: "Finance" }, { label: "Expenses & fuel" }]}
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="mr-1.5 size-4" />
            Log expense
          </Button>
        }
      />

      <div className="erp-page-body">
        <StatStrip>
          <Stat compact icon={Fuel} tone="warning" label="Fuel spend" value={formatPaise(fuelTotal)} />
          <Stat compact icon={Wrench} label="Maintenance & opex" value={formatPaise(nonFuelTotal)} />
          <Stat compact icon={Receipt} tone="danger" label="Total expenses" value={formatPaise(fuelTotal + nonFuelTotal)} />
        </StatStrip>

        <TableControlsBar
          controls={expTable}
          placeholder="Search category, machine, WO, notes…"
          filterLabel="Category"
          filterOptions={EXPENSE_FILTERS}
          sortOptions={EXPENSE_SORTS}
        />

        <ErpTable>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Category</TableHead>
                <TableHead>Machine</TableHead>
                <TableHead>WO / Ref</TableHead>
                <TableHead>Notes</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {expTable.pageItems.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-10 text-center text-sm text-muted-foreground">
                    {expTable.hasActiveFilters
                      ? "No expenses match your search or filter."
                      : "No expenses logged yet. Maintenance costs, field fuel entries, and manual entries appear here."}
                  </TableCell>
                </TableRow>
              ) : (
                expTable.pageItems.map((exp) => (
                  <TableRow key={exp.id}>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">{exp.category}</Badge>
                    </TableCell>
                    <TableCell className="font-medium">{exp.machineName ?? "—"}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{exp.workOrderRef ?? "—"}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{exp.notes}</TableCell>
                    <TableCell className="tabular-nums text-right font-semibold">{formatPaise(exp.amountPaise)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </ErpTable>
        <TablePagination controls={expTable} />
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Log Expense / Fuel Entry</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAdd} className="grid gap-4 py-2">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="exp-cat">Category</Label>
                <Select value={category} onValueChange={(v) => v && setCategory(v as typeof category)}>
                  <SelectTrigger id="exp-cat" className="w-full min-w-0">
                    <SelectValue>{CATEGORY_LABELS[category]}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fuel">Fuel</SelectItem>
                    <SelectItem value="repair">Repair</SelectItem>
                    <SelectItem value="spares">Spares</SelectItem>
                    <SelectItem value="transport">Transport</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="exp-machine">Machine (optional)</Label>
                <Select value={assetId} onValueChange={(v) => v && setAssetId(v)}>
                  <SelectTrigger id="exp-machine" className="w-full min-w-0">
                    <SelectValue placeholder="General / none">
                      {assetId === "none" ? "General / none" : (selectedMachine?.name ?? "General / none")}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">General / none</SelectItem>
                    {machines.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="exp-amt">Amount (INR)</Label>
                <Input id="exp-amt" type="number" min={1} value={amountInr} onChange={(e) => setAmountInr(e.target.value)} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="exp-lit">Liters (fuel only)</Label>
                <Input id="exp-lit" type="number" min={0} disabled={category !== "fuel"} value={liters} onChange={(e) => setLiters(e.target.value)} />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="exp-notes">Notes</Label>
              <Input id="exp-notes" placeholder="Receipt details" value={notes} onChange={(e) => setNotes(e.target.value)} required />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit">Save expense</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
