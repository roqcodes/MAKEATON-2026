"use client";

import { ErpTable } from "@/components/erp/erp-table";
import * as React from "react";
import { ArrowRight, CheckCircle2, Landmark, Plus, Sprout } from "lucide-react";

import { PageHeader } from "@/components/erp/page-header";
import { Stat, StatStrip } from "@/components/erp/stat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  TableControlsBar,
  TablePagination,
  useTableControls,
  type FilterOption,
  type SortOption,
} from "@/components/erp/table-controls";
import { useFinance } from "@/features/finance/finance-store";
import { useWorkspace } from "@/features/workspace/workspace-context";
import { formatPaise, type EquipmentLoan, type SubsidyClaim } from "@/lib/domain/finance";

const LOAN_SORTS: SortOption<EquipmentLoan>[] = [
  { value: "machine", label: "Machine", compare: (a, b) => a.machineName.localeCompare(b.machineName) },
  { value: "lender", label: "Lender", compare: (a, b) => a.lender.localeCompare(b.lender) },
  { value: "emi", label: "EMI amount", compare: (a, b) => a.emiPaise - b.emiPaise },
];

const SUBSIDY_FILTERS: FilterOption[] = [
  { value: "draft", label: "Draft" },
  { value: "submitted", label: "Submitted" },
  { value: "approved", label: "Approved" },
  { value: "received", label: "Received" },
];

const SUBSIDY_SORTS: SortOption<SubsidyClaim>[] = [
  { value: "machine", label: "Machine", compare: (a, b) => a.machineName.localeCompare(b.machineName) },
  { value: "scheme", label: "Scheme", compare: (a, b) => a.schemeName.localeCompare(b.schemeName) },
  { value: "amount", label: "Amount", compare: (a, b) => a.amountPaise - b.amountPaise },
];

export default function FinancingPage() {
  const { state, createLoan, recordLoanPayment, createSubsidy, advanceSubsidyStatus } = useFinance();
  const machines = useWorkspace().fleet.machines;
  const loanTable = useTableControls({
    items: state.loans,
    searchText: (l) => `${l.machineName} ${l.lender}`,
    sortOptions: LOAN_SORTS,
    defaultSort: "machine",
    defaultPageSize: 5,
  });
  const subTable = useTableControls({
    items: state.subsidies,
    searchText: (s) => `${s.machineName} ${s.schemeName} ${s.status}`,
    filterValue: (s) => s.status,
    sortOptions: SUBSIDY_SORTS,
    defaultSort: "machine",
  });

  const [loanOpen, setLoanOpen] = React.useState(false);
  const [subOpen, setSubOpen] = React.useState(false);

  const [loanAssetId, setLoanAssetId] = React.useState(machines[0]?.id ?? "");
  const [lender, setLender] = React.useState("");
  const [principalInr, setPrincipalInr] = React.useState("500000");
  const [emiInr, setEmiInr] = React.useState("12500");
  const [installmentCount, setInstallmentCount] = React.useState("12");
  const [firstDueDate, setFirstDueDate] = React.useState(() => new Date().toISOString().slice(0, 10));

  const [subAssetId, setSubAssetId] = React.useState(machines[0]?.id ?? "");
  const [schemeName, setSchemeName] = React.useState("SMAM Farm Mechanization");
  const [claimPercent, setClaimPercent] = React.useState("40");
  const [subAmountInr, setSubAmountInr] = React.useState("200000");

  React.useEffect(() => {
    if (!loanAssetId && machines[0]) setLoanAssetId(machines[0].id);
    if (!subAssetId && machines[0]) setSubAssetId(machines[0].id);
  }, [loanAssetId, subAssetId, machines]);

  const emiRemaining = state.loans.reduce(
    (sum, loan) =>
      sum +
      loan.installments
        .filter((i) => i.status !== "paid")
        .reduce((s, i) => s + i.amountPaise, 0),
    0,
  );
  const subsidyPipeline = state.subsidies
    .filter((s) => s.status !== "received")
    .reduce((sum, s) => sum + s.amountPaise, 0);

  const handleCreateLoan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loanAssetId || !lender.trim()) return;
    const ok = await createLoan({
      assetId: loanAssetId,
      lender: lender.trim(),
      principalInr: Number(principalInr) || 0,
      emiInr: Number(emiInr) || 0,
      installmentCount: Number(installmentCount) || 12,
      firstDueDate,
    });
    if (ok) {
      setLoanOpen(false);
      setLender("");
    }
  };

  const handleCreateSubsidy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subAssetId || !schemeName.trim()) return;
    const ok = await createSubsidy({
      assetId: subAssetId,
      schemeName: schemeName.trim(),
      claimPercent: Number(claimPercent) || 0,
      amountInr: Number(subAmountInr) || 0,
    });
    if (ok) {
      setSubOpen(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Financing & subsidies"
        description="Equipment loans, EMI installments, and subsidy claims."
        crumbs={[{ label: "Finance" }, { label: "Financing & subsidies" }]}
        actions={
          <>
            <Button variant="outline" onClick={() => setSubOpen(true)} disabled={machines.length === 0}>
              <Plus className="mr-1.5 size-4" />
              Subsidy claim
            </Button>
            <Button onClick={() => setLoanOpen(true)} disabled={machines.length === 0}>
              <Plus className="mr-1.5 size-4" />
              New loan
            </Button>
          </>
        }
      />

      <div className="erp-page-body">
        <StatStrip>
          <Stat compact icon={Landmark} tone="warning" label="EMI remaining" value={formatPaise(emiRemaining)} />
          <Stat compact icon={Sprout} tone="success" label="Subsidy pipeline" value={formatPaise(subsidyPipeline)} />
        </StatStrip>

        <Tabs defaultValue="emi" className="space-y-4">
          <TabsList>
            <TabsTrigger value="emi">Equipment EMI ({state.loans.length})</TabsTrigger>
            <TabsTrigger value="subsidies">Subsidy claims ({state.subsidies.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="emi" className="space-y-4">
            <TableControlsBar
              controls={loanTable}
              placeholder="Search machine, lender…"
              sortOptions={LOAN_SORTS}
            />
            {loanTable.pageItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed py-12 text-center text-sm text-muted-foreground">
                {loanTable.hasActiveFilters
                  ? "No loans match your search."
                  : <>No equipment loans yet. Click <span className="font-medium text-foreground">New loan</span> to generate an EMI schedule.</>}
              </div>
            ) : (
              loanTable.pageItems.map((loan) => (
                <Card key={loan.id} className="border-border/80 shadow-sm">
                  <CardHeader className="pb-2">
                    <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
                      <span>
                        {loan.machineName}{" "}
                        <span className="text-sm font-normal text-muted-foreground">
                          · {loan.lender}
                        </span>
                      </span>
                      <span className="tabular-nums text-sm font-semibold">
                        EMI {formatPaise(loan.emiPaise)} / mo
                      </span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Installment #</TableHead>
                          <TableHead>Due date</TableHead>
                          <TableHead className="text-right">Amount</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Action</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {loan.installments.map((inst) => (
                          <TableRow key={inst.id}>
                            <TableCell className="tabular-nums font-mono text-xs">#{inst.installmentNo}</TableCell>
                            <TableCell className="tabular-nums text-xs">{inst.dueDate}</TableCell>
                            <TableCell className="tabular-nums text-right font-medium">{formatPaise(inst.amountPaise)}</TableCell>
                            <TableCell>
                              <Badge
                                variant="outline"
                                className={
                                  inst.status === "overdue"
                                    ? "border-destructive/30 bg-destructive/10 text-destructive"
                                    : inst.status === "paid"
                                      ? "border-success/30 bg-success/15 text-success"
                                      : "border-warning/40 bg-warning/15 text-warning-foreground"
                                }
                              >
                                {inst.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              {inst.status !== "paid" ? (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => recordLoanPayment(loan.id, inst.id)}
                                >
                                  <CheckCircle2 className="mr-1.5 size-3.5" />
                                  Mark paid
                                </Button>
                              ) : (
                                <span className="text-xs text-muted-foreground">Paid</span>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              ))
            )}
            <TablePagination controls={loanTable} pageSizes={[5, 10, 20]} />
          </TabsContent>

          <TabsContent value="subsidies" className="space-y-3">
            <TableControlsBar
              controls={subTable}
              placeholder="Search machine, scheme…"
              filterLabel="Status"
              filterOptions={SUBSIDY_FILTERS}
              sortOptions={SUBSIDY_SORTS}
            />
            <ErpTable>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Machine</TableHead>
                    <TableHead>Scheme</TableHead>
                    <TableHead className="text-right">Claim %</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {subTable.pageItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="py-10 text-center text-sm text-muted-foreground">
                        {subTable.hasActiveFilters
                          ? "No subsidy claims match your search or filter."
                          : <>No subsidy claims yet. Click <span className="font-medium text-foreground">Subsidy claim</span> to track one.</>}
                      </TableCell>
                    </TableRow>
                  ) : (
                    subTable.pageItems.map((s) => (
                      <TableRow key={s.id}>
                        <TableCell className="font-medium">{s.machineName}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">{s.schemeName}</TableCell>
                        <TableCell className="tabular-nums text-right">{s.claimPercent}%</TableCell>
                        <TableCell className="tabular-nums text-right font-semibold">{formatPaise(s.amountPaise)}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize">{s.status}</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {s.status !== "received" ? (
                            <Button size="sm" variant="outline" onClick={() => advanceSubsidyStatus(s.id)}>
                              Advance
                              <ArrowRight className="ml-1.5 size-3.5" />
                            </Button>
                          ) : (
                            <span className="text-xs text-success">Received</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </ErpTable>
            <TablePagination controls={subTable} />
          </TabsContent>
        </Tabs>
      </div>

      {/* New Equipment Loan Dialog */}
      <Dialog open={loanOpen} onOpenChange={setLoanOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>New Equipment Loan</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateLoan} className="grid gap-4 py-2">
            <div className="grid gap-1.5">
              <Label htmlFor="ln-asset">Machine</Label>
              <Select value={loanAssetId} onValueChange={(v) => v && setLoanAssetId(v)}>
                <SelectTrigger id="ln-asset" className="w-full min-w-0">
                  <SelectValue placeholder="Choose machine">
                    {machines.find((m) => m.id === loanAssetId)?.name ?? "Choose machine"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {machines.map((m) => (
                    <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="ln-lender">Lender</Label>
              <Input id="ln-lender" placeholder="e.g. SBI Agri Loan" value={lender} onChange={(e) => setLender(e.target.value)} required />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="ln-principal">Principal (INR)</Label>
                <Input id="ln-principal" type="number" min={1} value={principalInr} onChange={(e) => setPrincipalInr(e.target.value)} required />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="ln-emi">Monthly EMI (INR)</Label>
                <Input id="ln-emi" type="number" min={1} value={emiInr} onChange={(e) => setEmiInr(e.target.value)} required />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="ln-count">Installments</Label>
                <Input id="ln-count" type="number" min={1} max={120} value={installmentCount} onChange={(e) => setInstallmentCount(e.target.value)} required />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="ln-date">First due date</Label>
                <Input id="ln-date" type="date" value={firstDueDate} onChange={(e) => setFirstDueDate(e.target.value)} required />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setLoanOpen(false)}>Cancel</Button>
              <Button type="submit">Create loan</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* New Subsidy Claim Dialog */}
      <Dialog open={subOpen} onOpenChange={setSubOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>New Subsidy Claim</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateSubsidy} className="grid gap-4 py-2">
            <div className="grid gap-1.5">
              <Label htmlFor="sub-asset">Machine</Label>
              <Select value={subAssetId} onValueChange={(v) => v && setSubAssetId(v)}>
                <SelectTrigger id="sub-asset" className="w-full min-w-0">
                  <SelectValue placeholder="Choose machine">
                    {machines.find((m) => m.id === subAssetId)?.name ?? "Choose machine"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {machines.map((m) => (
                    <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="sub-scheme">Scheme name</Label>
              <Input id="sub-scheme" value={schemeName} onChange={(e) => setSchemeName(e.target.value)} required />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="sub-pct">Claim %</Label>
                <Input id="sub-pct" type="number" min={1} max={100} value={claimPercent} onChange={(e) => setClaimPercent(e.target.value)} required />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="sub-amt">Amount (INR)</Label>
                <Input id="sub-amt" type="number" min={1} value={subAmountInr} onChange={(e) => setSubAmountInr(e.target.value)} required />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setSubOpen(false)}>Cancel</Button>
              <Button type="submit">Create claim</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
