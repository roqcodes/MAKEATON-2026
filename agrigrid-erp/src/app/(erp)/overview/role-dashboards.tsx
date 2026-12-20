"use client";

import Link from "next/link";
import { motion } from "motion/react";
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  Clock,
  FileText,
  IndianRupee,
  Package,
  Receipt,
  ShieldAlert,
  Tractor,
  Wallet,
  Wrench,
} from "lucide-react";

import { PageHeader } from "@/components/erp/page-header";
import { Stat, StatStrip } from "@/components/erp/stat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/features/workspace/workspace-context";
import { formatPaise, invoiceOutstandingPaise } from "@/lib/domain/finance";
import { cn } from "@/lib/utils";

function QuickAction({
  href,
  icon: Icon,
  label,
  tone = "default",
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  tone?: "default" | "primary" | "warning" | "danger";
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex min-h-[56px] items-center gap-3 rounded-2xl border border-border/70 bg-canvas px-3.5 py-3 text-sm font-medium shadow-soft transition-colors active:scale-[0.98] hover:bg-muted/50",
        tone === "primary" && "border-primary/30 bg-primary/5 text-primary",
        tone === "warning" && "border-warning/40 bg-warning/10 text-warning-foreground",
        tone === "danger" && "border-destructive/30 bg-destructive/5 text-destructive",
      )}
    >
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted/70",
          tone === "primary" && "bg-primary/15 text-primary",
          tone === "warning" && "bg-warning/20 text-warning-foreground",
          tone === "danger" && "bg-destructive/15 text-destructive",
        )}
      >
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      <ArrowRight className="size-3.5 shrink-0 opacity-50" />
    </Link>
  );
}

function DashboardCard({
  title,
  href,
  linkLabel = "View all",
  children,
}: {
  title: string;
  href?: string;
  linkLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border/60 bg-canvas p-4 shadow-soft md:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-display text-[15px] font-semibold tracking-tight">{title}</h2>
        {href ? (
          <Button variant="ghost" size="sm" className="h-8 text-xs" nativeButton={false} render={<Link href={href} />}>
            {linkLabel}
            <ArrowRight className="size-3.5" />
          </Button>
        ) : null}
      </div>
      {children}
    </section>
  );
}

// ---------------------------------------------------------------------------
// MECHANIC DASHBOARD (Workshop-first: Breakdowns, Service Due, Spare Parts)
// ---------------------------------------------------------------------------

export function MechanicDashboard({
  orgName,
  dateLabel,
}: {
  orgName: string;
  dateLabel: string;
}) {
  const { fleet } = useWorkspace();
  const openBreakdowns = fleet.breakdowns.filter((b) => b.status !== "resolved");
  const machinesDown = fleet.machines.filter(
    (m) => m.status === "breakdown" || m.status === "maintenance",
  );
  const dueServices = fleet.maintenanceSchedules
    .filter((s) => s.isActive)
    .map((s) => {
      const machine = fleet.machines.find((m) => m.id === s.machineId);
      const currentHours = machine?.engineHours ?? 0;
      const hoursLeft = s.lastServiceEngineHours + s.intervalEngineHours - currentHours;
      return { ...s, machineName: machine?.name ?? "Machine", currentHours, hoursLeft };
    })
    .filter((s) => s.hoursLeft <= 50)
    .sort((a, b) => a.hoursLeft - b.hoursLeft);
  const lowStockParts = fleet.spareParts.filter((p) => p.quantityOnHand <= p.reorderLevel);

  return (
    <>
      <PageHeader
        title="Workshop & fleet health"
        meta={<p className="text-xs text-muted-foreground">{orgName} · Mechanic · {dateLabel}</p>}
        actions={
          <Button variant="outline" size="sm" nativeButton={false} render={<Link href="/fleet/breakdowns" />}>
            <AlertTriangle className="mr-1.5 size-4" />
            Breakdowns
          </Button>
        }
      />

      <motion.div
        className="erp-page-body"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        <StatStrip scroll className="w-full">
          <Stat
            compact
            icon={ShieldAlert}
            tone={openBreakdowns.length > 0 ? "danger" : "success"}
            label="Open breakdowns"
            value={String(openBreakdowns.length)}
            className="min-w-[140px]"
          />
          <Stat
            compact
            icon={Wrench}
            tone={dueServices.length > 0 ? "warning" : "success"}
            label="Services due"
            value={String(dueServices.length)}
            className="min-w-[140px]"
          />
          <Stat
            compact
            icon={Tractor}
            tone={machinesDown.length > 0 ? "warning" : "info"}
            label="Machines down"
            value={String(machinesDown.length)}
            className="min-w-[140px]"
          />
          <Stat
            compact
            icon={Package}
            tone={lowStockParts.length > 0 ? "danger" : "success"}
            label="Low spare parts"
            value={String(lowStockParts.length)}
            className="min-w-[140px]"
          />
        </StatStrip>

        {/* Mobile-first Quick Actions */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <QuickAction href="/fleet/breakdowns" icon={ShieldAlert} label="Breakdowns" tone={openBreakdowns.length > 0 ? "danger" : "default"} />
          <QuickAction href="/fleet/maintenance" icon={Wrench} label="Maintenance" tone="primary" />
          <QuickAction href="/fleet/spare-parts" icon={Package} label="Spare parts" tone={lowStockParts.length > 0 ? "warning" : "default"} />
          <QuickAction href="/fleet/machinery" icon={Tractor} label="Machinery" />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <DashboardCard title="Open breakdowns" href="/fleet/breakdowns">
            {openBreakdowns.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">All machines are running smoothly.</p>
            ) : (
              <ul className="space-y-2">
                {openBreakdowns.slice(0, 6).map((b) => {
                  const machine = fleet.machines.find((m) => m.id === b.machineId);
                  return (
                    <li key={b.id} className="flex items-start justify-between gap-3 rounded-xl border border-destructive/20 bg-destructive/5 px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{machine?.name ?? "Machine"}</p>
                        <p className="line-clamp-2 text-xs text-muted-foreground">{b.description}</p>
                      </div>
                      <Badge variant="outline" className="shrink-0 capitalize border-destructive/30 text-destructive">
                        {b.severity}
                      </Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </DashboardCard>

          <DashboardCard title="Service due soon" href="/fleet/maintenance">
            {dueServices.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No periodic services due within 50 engine hours.</p>
            ) : (
              <ul className="space-y-2">
                {dueServices.slice(0, 6).map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-3 rounded-xl border bg-muted/20 px-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{s.machineName}</p>
                      <p className="truncate text-xs text-muted-foreground">{s.taskName}</p>
                    </div>
                    <Badge
                      variant="outline"
                      className={cn(
                        "shrink-0 tabular-nums",
                        s.hoursLeft <= 0
                          ? "border-destructive/30 bg-destructive/10 text-destructive"
                          : "border-warning/40 bg-warning/15 text-warning-foreground",
                      )}
                    >
                      {s.hoursLeft <= 0 ? `${Math.abs(Math.round(s.hoursLeft))}h overdue` : `${Math.round(s.hoursLeft)}h left`}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </DashboardCard>
        </div>

        <DashboardCard title="Low stock spare parts" href="/fleet/spare-parts">
          {lowStockParts.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">All spare parts are above reorder levels.</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {lowStockParts.slice(0, 6).map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-xl border px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{p.name}</p>
                    <p className="font-mono text-[11px] text-muted-foreground">{p.sku}</p>
                  </div>
                  <Badge variant="outline" className="shrink-0 tabular-nums border-destructive/30 text-destructive">
                    {p.quantityOnHand} / {p.reorderLevel}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </DashboardCard>
      </motion.div>
    </>
  );
}

// ---------------------------------------------------------------------------
// ACCOUNTS DASHBOARD (Finance-first: Billing, Collections, Deposits, Payouts)
// ---------------------------------------------------------------------------

export function AccountsDashboard({
  orgName,
  dateLabel,
}: {
  orgName: string;
  dateLabel: string;
}) {
  const { finance } = useWorkspace();
  const totalBilled = finance.invoices.reduce((sum, i) => sum + i.totalPaise, 0);
  const totalCollected = finance.invoices.reduce((sum, i) => sum + i.paidPaise, 0);
  const totalOutstanding = finance.invoices.reduce((sum, i) => sum + invoiceOutstandingPaise(i), 0);
  const heldDeposits = finance.deposits
    .filter((d) => d.status === "held" || d.status === "pending_settlement")
    .reduce((sum, d) => sum + d.amountPaise, 0);
  const pendingApprovals = finance.timeEntries.filter((t) => t.status === "pending").length;
  const openInvoices = finance.invoices.filter((i) => i.status !== "paid" && i.status !== "void");
  const openDeposits = finance.deposits.filter((d) => d.status === "held" || d.status === "pending_settlement");

  return (
    <>
      <PageHeader
        title="Accounts overview"
        meta={<p className="text-xs text-muted-foreground">{orgName} · Accounts · {dateLabel}</p>}
        actions={
          <Button variant="harvest" size="sm" nativeButton={false} render={<Link href="/finance/invoices" />}>
            <FileText className="mr-1.5 size-4" />
            Invoices
          </Button>
        }
      />

      <motion.div
        className="erp-page-body"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        <StatStrip scroll className="w-full">
          <Stat compact icon={FileText} label="Total billed" value={formatPaise(totalBilled)} className="min-w-[144px]" />
          <Stat compact icon={Banknote} tone="success" label="Collected" value={formatPaise(totalCollected)} className="min-w-[144px]" />
          <Stat compact icon={IndianRupee} tone="warning" label="Outstanding" value={formatPaise(totalOutstanding)} className="min-w-[144px]" />
          <Stat compact icon={Wallet} tone="info" label="Deposits held" value={formatPaise(heldDeposits)} className="min-w-[144px]" />
          <Stat compact icon={Clock} label="Pending approvals" value={String(pendingApprovals)} className="min-w-[144px]" />
        </StatStrip>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <QuickAction href="/finance/invoices" icon={FileText} label="Invoices" tone="primary" />
          <QuickAction href="/finance/payments" icon={Banknote} label="Payments" />
          <QuickAction href="/finance/deposits" icon={Wallet} label="Deposits" />
          <QuickAction href="/finance/expenses" icon={Receipt} label="Expenses" />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <DashboardCard title="Open invoices" href="/finance/invoices">
            {openInvoices.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No open invoices right now.</p>
            ) : (
              <ul className="space-y-2">
                {openInvoices.slice(0, 6).map((inv) => (
                  <li key={inv.id} className="flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{inv.customerName}</p>
                      <p className="font-mono text-[11px] text-muted-foreground">{inv.invoiceNo}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="tabular-nums text-sm font-semibold">{formatPaise(invoiceOutstandingPaise(inv))}</p>
                      <p className="text-[10px] capitalize text-muted-foreground">{inv.status.replace("_", " ")}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </DashboardCard>

          <DashboardCard title="Held tool deposits" href="/finance/deposits">
            {openDeposits.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No held deposits waiting settlement.</p>
            ) : (
              <ul className="space-y-2">
                {openDeposits.slice(0, 6).map((dep) => (
                  <li key={dep.id} className="flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{dep.customerName}</p>
                      <p className="truncate text-xs text-muted-foreground">{dep.toolName}</p>
                    </div>
                    <span className="shrink-0 tabular-nums text-sm font-semibold text-info">
                      {formatPaise(dep.amountPaise)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </DashboardCard>
        </div>
      </motion.div>
    </>
  );
}
