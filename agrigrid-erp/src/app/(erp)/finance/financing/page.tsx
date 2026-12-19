"use client";

import { ArrowRight, CheckCircle2 } from "lucide-react";

import { PageHeader } from "@/components/erp/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

export default function FinancingPage() {
  const { state, recordLoanPayment, advanceSubsidyStatus } = useFinance();

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="Financing & subsidies"
        description="Track equipment EMI obligations with overdue flags and government subsidy claim workflows separately from farmer invoices."
        crumbs={[{ label: "Finance" }, { label: "Financing & subsidies" }]}
      />

      <div className="flex-1 space-y-6 p-4 md:p-6">
        <Tabs defaultValue="emi" className="space-y-4">
          <TabsList>
            <TabsTrigger value="emi">Equipment EMI ({state.loans.length})</TabsTrigger>
            <TabsTrigger value="subsidies">Subsidy claims ({state.subsidies.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="emi" className="space-y-4">
            {state.loans.map((loan) => (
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
            ))}
          </TabsContent>

          <TabsContent value="subsidies">
            <div className="overflow-x-auto rounded-lg border bg-card">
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
                  {state.subsidies.map((s) => (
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
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
