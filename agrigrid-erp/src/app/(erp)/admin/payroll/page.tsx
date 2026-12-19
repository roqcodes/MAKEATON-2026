"use client";

import { ChevronDown, ChevronRight, Wallet } from "lucide-react";
import * as React from "react";

import { EmployeeAvatar } from "@/features/hr/components/employee-avatar";
import { useHr } from "@/features/hr/hr-store";
import { useFinance } from "@/features/finance/finance-store";
import { ErpTable } from "@/components/erp/erp-table";
import { FormField, erpControlClass } from "@/components/erp/form-field";
import { PageHeader } from "@/components/erp/page-header";
import { Stat, StatStrip } from "@/components/erp/stat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { formatPaise } from "@/lib/domain/finance";

const MONTHS = [
  { value: 1, label: "January" },
  { value: 2, label: "February" },
  { value: 3, label: "March" },
  { value: 4, label: "April" },
  { value: 5, label: "May" },
  { value: 6, label: "June" },
  { value: 7, label: "July" },
  { value: 8, label: "August" },
  { value: 9, label: "September" },
  { value: 10, label: "October" },
  { value: 11, label: "November" },
  { value: 12, label: "December" },
];

export default function PayrollPage() {
  const { state: financeState } = useFinance();
  const { payrollPreview, markMonthPaid, isMonthPaid, addAdjustment, state: hrState } = useHr();

  const [year, setYear] = React.useState(2026);
  const [month, setMonth] = React.useState(12);
  const [expanded, setExpanded] = React.useState<string | null>(null);

  const [adjEmployeeId, setAdjEmployeeId] = React.useState("");
  const [adjKind, setAdjKind] = React.useState<"bonus" | "deduction">("bonus");
  const [adjLabel, setAdjLabel] = React.useState("");
  const [adjAmount, setAdjAmount] = React.useState(500);

  const rows = payrollPreview(year, month);
  const paid = isMonthPaid(year, month);

  const headcount = rows.length;
  const grossNet = rows.reduce((s, r) => s + r.breakdown.netPaise, 0);
  const pendingHours = financeState.timeEntries.filter((t) => t.status === "pending").length;

  const activeEmployees = hrState.employees.filter((e) => e.employmentStatus === "active");

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Payroll"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select value={String(month)} onValueChange={(v) => v && setMonth(Number(v))}>
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MONTHS.map((m) => (
                  <SelectItem key={m.value} value={String(m.value)}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              type="number"
              className={`w-24 ${erpControlClass}`}
              value={year}
              onChange={(e) => setYear(Number(e.target.value) || year)}
            />
            {paid ? (
              <Badge variant="outline" className="border-success/30 bg-success/15 text-success">
                Paid
              </Badge>
            ) : (
              <Button onClick={() => markMonthPaid(year, month)}>
                <Wallet className="mr-1.5 size-4" />
                Mark month paid
              </Button>
            )}
          </div>
        }
      />

      <div className="erp-page-body">
        <StatStrip>
          <Stat label="Active headcount" value={String(headcount)} />
          <Stat label="Total net" value={formatPaise(grossNet)} tone="success" />
          <Stat
            label="Hours pending approval"
            value={String(pendingHours)}
            tone={pendingHours > 0 ? "warning" : "default"}
          />
        </StatStrip>

        {!paid ? (
          <div className="rounded-2xl border border-border/60 bg-surface/50 p-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Period adjustment
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <FormField label="Employee" htmlFor="adj-emp">
                <Select value={adjEmployeeId} onValueChange={(v) => v && setAdjEmployeeId(v)}>
                  <SelectTrigger id="adj-emp" className={erpControlClass}>
                    <SelectValue placeholder="Select…" />
                  </SelectTrigger>
                  <SelectContent>
                    {activeEmployees.map((e) => (
                      <SelectItem key={e.id} value={e.id}>
                        {e.fullName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
              <FormField label="Type" htmlFor="adj-type">
                <Select
                  value={adjKind}
                  onValueChange={(v) => v && setAdjKind(v as "bonus" | "deduction")}
                >
                  <SelectTrigger id="adj-type" className={erpControlClass}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bonus">Bonus</SelectItem>
                    <SelectItem value="deduction">Deduction</SelectItem>
                  </SelectContent>
                </Select>
              </FormField>
              <FormField label="Label" htmlFor="adj-label">
                <Input
                  id="adj-label"
                  className={erpControlClass}
                  value={adjLabel}
                  onChange={(e) => setAdjLabel(e.target.value)}
                />
              </FormField>
              <FormField label="INR" htmlFor="adj-amt">
                <Input
                  id="adj-amt"
                  type="number"
                  min={1}
                  className={erpControlClass}
                  value={adjAmount}
                  onChange={(e) => setAdjAmount(Number(e.target.value) || 0)}
                />
              </FormField>
              <div className="flex items-end">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  disabled={!adjEmployeeId || !adjLabel || adjAmount <= 0}
                  onClick={() => {
                    void addAdjustment({
                      employeeId: adjEmployeeId,
                      year,
                      month,
                      kind: adjKind,
                      label: adjLabel,
                      amountInr: adjAmount,
                    }).then((ok) => {
                      if (ok) {
                        setAdjLabel("");
                        setAdjAmount(500);
                      }
                    });
                  }}
                >
                  Add
                </Button>
              </div>
            </div>
          </div>
        ) : null}

        <ErpTable>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10" />
                <TableHead>Employee</TableHead>
                <TableHead className="text-right">Base</TableHead>
                <TableHead className="text-right">Allowances</TableHead>
                <TableHead className="text-right">Job hours</TableHead>
                <TableHead className="text-right">OT</TableHead>
                <TableHead className="text-right">Bonus</TableHead>
                <TableHead className="text-right">Deductions</TableHead>
                <TableHead className="text-right">Net</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(({ employee, breakdown }) => {
                const isOpen = expanded === employee.id;
                return (
                  <React.Fragment key={employee.id}>
                    <TableRow>
                      <TableCell>
                        <button
                          type="button"
                          className="rounded-lg p-1 text-muted-foreground hover:bg-surface"
                          onClick={() => setExpanded(isOpen ? null : employee.id)}
                          aria-expanded={isOpen}
                        >
                          {isOpen ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
                        </button>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <EmployeeAvatar name={employee.fullName} src={employee.avatarDataUrl} />
                          <div>
                            <p className="font-medium">{employee.fullName}</p>
                            {breakdown.pendingTimeEntryIds.length > 0 ? (
                              <p className="text-xs text-warning">
                                {breakdown.pendingTimeEntryIds.length} h pending approval
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="tabular-nums text-right">{formatPaise(breakdown.basePaise)}</TableCell>
                      <TableCell className="tabular-nums text-right">{formatPaise(breakdown.allowancesPaise)}</TableCell>
                      <TableCell className="tabular-nums text-right">{formatPaise(breakdown.jobPayPaise)}</TableCell>
                      <TableCell className="tabular-nums text-right">{formatPaise(breakdown.overtimePaise)}</TableCell>
                      <TableCell className="tabular-nums text-right">{formatPaise(breakdown.bonusPaise)}</TableCell>
                      <TableCell className="tabular-nums text-right">
                        {formatPaise(breakdown.deductionsPaise + breakdown.leaveDeductionPaise)}
                      </TableCell>
                      <TableCell className="tabular-nums text-right font-semibold">
                        {formatPaise(breakdown.netPaise)}
                      </TableCell>
                    </TableRow>
                    {isOpen ? (
                      <TableRow className="bg-surface/40 hover:bg-surface/40">
                        <TableCell colSpan={9}>
                          <ul className="space-y-1 py-2 text-sm">
                            {breakdown.items.map((item) => (
                              <li key={`${item.code}-${item.label}`} className="flex justify-between gap-4">
                                <span className="text-muted-foreground">{item.label}</span>
                                <span className="tabular-nums font-medium">{formatPaise(item.amountPaise)}</span>
                              </li>
                            ))}
                          </ul>
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </React.Fragment>
                );
              })}
            </TableBody>
          </Table>
        </ErpTable>
      </div>
    </div>
  );
}