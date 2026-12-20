"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Droplets,
  Gauge,
  MessageCircle,
  Pause,
  Phone,
  Play,
  Ruler,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { WorkOrder } from "@/lib/domain/operations";
import type { ServiceResult } from "@/lib/services/interfaces";
import { formatWhen, jobStatusLabel, phoneHref, whatsappHref } from "@/lib/ops/format";
import {
  completeWorkOrderRecord,
  confirmFarmerRecord,
  pauseWorkOrderRecord,
  recordFuelRecord,
  recordMeasurementRecord,
  recordMeterRecord,
  startWorkOrderRecord,
} from "@/lib/server/workspace-mutate";
import { cn } from "@/lib/utils";

const tap = "h-11 w-full rounded-xl text-sm font-medium";

export function JobWorkspace({ job, fuelLiters }: { job: WorkOrder; fuelLiters: number }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [meterStart, setMeterStart] = React.useState(String(job.meterStart ?? ""));
  const [meterEnd, setMeterEnd] = React.useState(String(job.meterEnd ?? ""));
  const [acres, setAcres] = React.useState(String(job.measurement?.areaAcres ?? job.bookedAcres ?? ""));
  const [idle, setIdle] = React.useState(String(job.measurement?.idleMinutes ?? 0));
  const [disputed, setDisputed] = React.useState(Boolean(job.measurement?.isDisputed));
  const [fuel, setFuel] = React.useState("20");
  const [farmerName, setFarmerName] = React.useState(job.customerName);

  // Sync local form fields whenever server updates arrive (e.g. manager resolves dispute)
  React.useEffect(() => {
    setMeterStart(String(job.meterStart ?? ""));
    setMeterEnd(String(job.meterEnd ?? ""));
    setAcres(String(job.measurement?.areaAcres ?? job.bookedAcres ?? ""));
    setIdle(String(job.measurement?.idleMinutes ?? 0));
    setDisputed(Boolean(job.measurement?.isDisputed));
    setFarmerName(job.farmerConfirmation?.farmerName ?? job.customerName);
  }, [job]);

  const call = phoneHref(job.customerPhone);
  const wa = whatsappHref(job.customerPhone);

  async function run(pending: Promise<ServiceResult<unknown>>, success: string) {
    setBusy(true);
    const res = await pending;
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error.message);
      return false;
    }
    toast.success(success);
    router.refresh();
    return true;
  }

  const live = job.status === "in_progress" || job.status === "paused" || job.status === "disputed";
  const ready = job.status === "scheduled" || job.status === "paused";

  return (
    <div className="space-y-5">
      <section className="rounded-3xl bg-primary p-5 text-primary-foreground shadow-float md:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-primary-foreground/75">
              {job.workOrderNo} · {jobStatusLabel(job.status)}
              {job.pauseReason ? ` (${job.pauseReason.replace("_", " ")})` : ""}
            </p>
            <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight md:text-3xl">
              {job.customerName || "Farmer"}
            </h1>
            <p className="mt-1 text-sm text-primary-foreground/80">
              {job.villageName}
              {job.fieldLabel ? ` · ${job.fieldLabel}` : ""}
            </p>
            <p className="mt-2 text-sm tabular-nums text-primary-foreground/90">
              {job.serviceName} · {job.machineName || "Machine TBC"} · {job.bookedAcres || "—"} ac
            </p>
            <p className="mt-1 text-xs text-primary-foreground/70">{formatWhen(job.scheduledDate)}</p>
          </div>

          <div className="grid grid-cols-2 gap-2 md:flex md:w-auto md:shrink-0">
            {call ? (
              <Button
                nativeButton={false}
                render={<a href={call} />}
                className={cn(tap, "bg-primary-foreground px-5 text-primary hover:bg-primary-foreground/90 md:w-auto")}
              >
                <Phone className="size-4" />
                Call
              </Button>
            ) : (
              <Button disabled className={cn(tap, "md:w-auto")}>
                No phone
              </Button>
            )}
            {wa ? (
              <Button
                nativeButton={false}
                variant="outline"
                render={<a href={wa} target="_blank" rel="noreferrer" />}
                className={cn(tap, "border-primary-foreground/30 bg-transparent px-5 text-primary-foreground md:w-auto")}
              >
                <MessageCircle className="size-4" />
                WhatsApp
              </Button>
            ) : (
              <Button disabled variant="outline" className={cn(tap, "border-primary-foreground/30 text-primary-foreground md:w-auto")}>
                WhatsApp
              </Button>
            )}
          </div>
        </div>
      </section>

      {job.status === "paused" && job.pauseReason === "breakdown" ? (
        <div className="flex items-start gap-2.5 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <span>
            Paused due to machine breakdown. The mechanic has been alerted — resume once repairs are cleared.
          </span>
        </div>
      ) : null}

      {ready ? (
        <section className="rounded-2xl border border-border/60 bg-canvas p-4 shadow-soft md:p-5">
          <Label htmlFor="meter-start" className="flex items-center gap-1.5 text-sm">
            <Gauge className="size-4" /> Start hour meter
          </Label>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Input
              id="meter-start"
              className="h-11 rounded-xl text-base tabular-nums sm:max-w-xs"
              inputMode="decimal"
              type="number"
              step="0.1"
              value={meterStart}
              onChange={(e) => setMeterStart(e.target.value)}
              placeholder="e.g. 1240.5"
            />
            <Button
              className={cn(tap, "sm:w-auto sm:px-6")}
              variant="harvest"
              disabled={busy}
              onClick={() => {
                const parsed = meterStart.trim() === "" ? undefined : Number(meterStart);
                if (parsed !== undefined && (!Number.isFinite(parsed) || parsed < 0)) {
                  toast.error("Enter a valid start hour meter.");
                  return;
                }
                void run(startWorkOrderRecord(job.id, parsed), job.status === "paused" ? "Job resumed." : "Job started.");
              }}
            >
              <Play className="size-4" />
              {job.status === "paused" ? "Resume job" : "Start job"}
            </Button>
          </div>
        </section>
      ) : null}

      {live ? (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            <section className="rounded-2xl border border-border/60 bg-canvas p-4 shadow-soft md:p-5">
              <p className="flex items-center gap-1.5 text-sm font-medium">
                <Droplets className="size-4" /> Diesel
              </p>
              <p className="mt-1 text-xs text-muted-foreground">Logged so far: {fuelLiters} L</p>
              <Input
                className="mt-2 h-11 rounded-xl text-base tabular-nums"
                inputMode="decimal"
                type="number"
                min={1}
                value={fuel}
                onChange={(e) => setFuel(e.target.value)}
                aria-label="Liters"
              />
              <Button
                className={cn(tap, "mt-3")}
                variant="outline"
                disabled={busy}
                onClick={() => {
                  const liters = Number(fuel);
                  if (!Number.isFinite(liters) || liters <= 0) {
                    toast.error("Enter liters greater than zero.");
                    return;
                  }
                  void run(
                    recordFuelRecord({ workOrderId: job.id, liters, ratePerLiterInr: 95 }),
                    "Diesel logged.",
                  );
                }}
              >
                Log diesel
              </Button>
            </section>

            <section className="rounded-2xl border border-border/60 bg-canvas p-4 shadow-soft md:p-5">
              <Label htmlFor="meter-end" className="flex items-center gap-1.5 text-sm">
                <Gauge className="size-4" /> End hour meter
              </Label>
              <p className="mt-1 text-xs text-muted-foreground">
                Start reading: {job.meterStart != null ? `${job.meterStart} h` : "not recorded"}
              </p>
              <Input
                id="meter-end"
                className="mt-2 h-11 rounded-xl text-base tabular-nums"
                inputMode="decimal"
                type="number"
                step="0.1"
                value={meterEnd}
                onChange={(e) => setMeterEnd(e.target.value)}
              />
              <Button
                className={cn(tap, "mt-3")}
                variant="outline"
                disabled={busy}
                onClick={() => {
                  const val = Number(meterEnd);
                  if (!Number.isFinite(val) || val < 0) {
                    toast.error("Enter a valid end hour meter.");
                    return;
                  }
                  void run(
                    recordMeterRecord({
                      workOrderId: job.id,
                      readingType: "end",
                      engineHours: val,
                    }),
                    "End meter saved.",
                  );
                }}
              >
                Save end meter
              </Button>
            </section>

            <section className="rounded-2xl border border-border/60 bg-canvas p-4 shadow-soft md:p-5">
              <p className="flex items-center gap-1.5 text-sm font-medium">
                <Ruler className="size-4" /> Acres completed
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="acres" className="text-xs text-muted-foreground">
                    Measured acres
                  </Label>
                  <Input
                    id="acres"
                    className="mt-1 h-11 rounded-xl text-base tabular-nums"
                    inputMode="decimal"
                    type="number"
                    step="0.1"
                    value={acres}
                    onChange={(e) => setAcres(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="idle" className="text-xs text-muted-foreground">
                    Idle minutes
                  </Label>
                  <Input
                    id="idle"
                    className="mt-1 h-11 rounded-xl text-base tabular-nums"
                    inputMode="numeric"
                    type="number"
                    min={0}
                    value={idle}
                    onChange={(e) => setIdle(e.target.value)}
                  />
                </div>
              </div>
              <label className="mt-3 flex min-h-11 items-center gap-3 rounded-xl bg-muted/60 px-3 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-[var(--primary)]"
                  checked={disputed}
                  onChange={(e) => setDisputed(e.target.checked)}
                />
                Farmer disagrees on area
              </label>
              <Button
                className={cn(tap, "mt-3")}
                variant="outline"
                disabled={busy}
                onClick={() => {
                  const val = Number(acres);
                  if (!Number.isFinite(val) || val <= 0) {
                    toast.error("Enter measured acres greater than zero.");
                    return;
                  }
                  void run(
                    recordMeasurementRecord({
                      workOrderId: job.id,
                      areaAcres: val,
                      idleMinutes: Number(idle) || 0,
                      isDisputed: disputed,
                    }),
                    disputed ? "Dispute flagged for manager." : "Acres saved.",
                  );
                }}
              >
                Save measurement
              </Button>
            </section>

            <section className="rounded-2xl border border-border/60 bg-canvas p-4 shadow-soft md:p-5">
              <p className="flex items-center gap-1.5 text-sm font-medium">
                <ShieldCheck className="size-4" /> Farmer confirmation
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {job.farmerConfirmation ? "Confirmed with farmer." : "Required before completing job."}
              </p>
              <Input
                className="mt-2 h-11 rounded-xl text-base"
                value={farmerName}
                onChange={(e) => setFarmerName(e.target.value)}
                autoComplete="name"
                aria-label="Farmer name"
                disabled={Boolean(job.farmerConfirmation)}
              />
              <Button
                className={cn(tap, "mt-3")}
                variant="outline"
                disabled={busy || Boolean(job.farmerConfirmation)}
                onClick={() =>
                  run(
                    confirmFarmerRecord({
                      workOrderId: job.id,
                      farmerName: farmerName.trim() || job.customerName,
                      method: "manual",
                      otpVerified: true,
                    }),
                    "Farmer confirmed.",
                  )
                }
              >
                {job.farmerConfirmation ? "Confirmed" : "Confirm with farmer"}
              </Button>
            </section>
          </div>

          {job.status === "in_progress" ? (
            <div className="grid grid-cols-2 gap-3 md:max-w-md">
              <Button
                className={tap}
                variant="outline"
                disabled={busy}
                onClick={() => run(pauseWorkOrderRecord(job.id, "rain"), "Paused for rain.")}
              >
                <Pause className="size-4" />
                Pause (Rain)
              </Button>
              <Button
                className={cn(tap, "border-destructive/30 text-destructive hover:bg-destructive/10")}
                variant="outline"
                disabled={busy}
                onClick={() =>
                  run(
                    pauseWorkOrderRecord(job.id, "breakdown"),
                    "Paused for breakdown and alert sent to mechanic.",
                  )
                }
              >
                <AlertTriangle className="size-4" />
                Pause (Breakdown)
              </Button>
            </div>
          ) : null}

          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            {job.status === "disputed" ? (
              <p className="text-sm text-destructive">
                Your manager must resolve the acreage dispute before completion.
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                Complete after recording acres and farmer confirmation.
              </p>
            )}
            <Button
              className={cn(tap, "h-12 md:w-auto md:px-8")}
              variant="harvest"
              disabled={busy || job.status === "disputed"}
              onClick={() => run(completeWorkOrderRecord(job.id), "Job completed.")}
            >
              <CheckCircle2 className="size-5" />
              Complete job
            </Button>
          </div>
        </>
      ) : null}

      {job.status === "completed" ? (
        <section className="rounded-2xl border border-success/30 bg-success/10 p-4 text-sm text-success">
          This job is complete. Hours are with accounts for payout.
        </section>
      ) : null}
    </div>
  );
}
