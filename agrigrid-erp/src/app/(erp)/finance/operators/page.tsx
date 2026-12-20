"use client";

import { ErpTable } from "@/components/erp/erp-table";
import { CheckCircle2, Clock, Wallet } from "lucide-react";

import { PageHeader } from "@/components/erp/page-header";
import { Stat, StatStrip } from "@/components/erp/stat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useFinance } from "@/features/finance/finance-store";
import { formatPaise } from "@/lib/domain/finance";

export default function OperatorCompensationPage() {
  const { state, approveTimeEntry, createOperatorPayout } = useFinance();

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

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Operator compensation"
        description="Approve operator time entries from completed work orders and generate payout batches."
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

          <TabsContent value="entries">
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
                  {state.timeEntries.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="py-10 text-center text-sm text-muted-foreground">
                        No operator time entries yet. Entries are created automatically when assigned work orders are completed.
                      </TableCell>
                    </TableRow>
                  ) : (
                    state.timeEntries.map((te) => (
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
                            <Button size="sm" variant="outline" onClick={() => approveTimeEntry(te.id)}>
                              <CheckCircle2 className="mr-1.5 size-3.5" />
                              Approve
                            </Button>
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
          </TabsContent>

          <TabsContent value="payouts">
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
                  {state.payouts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-10 text-center text-sm text-muted-foreground">
                        No payout batches generated yet. Approve time entries above to pay operators.
                      </TableCell>
                    </TableRow>
                  ) : (
                    state.payouts.map((po) => (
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
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
