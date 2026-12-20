"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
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

const tap = "h-12 w-full rounded-2xl text-base";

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
    <div className="space-y-4">
      <section className="rounded-3xl bg-primary p-5 text-primary-foreground shadow-float">
        <p className="text-xs font-medium uppercase tracking-wider text-primary-foreground/70">
          {job.workOrderNo} · {jobStatusLabel(job.status)}
        </p>
        <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight">{job.customerName || "Farmer"}</h1>
        <p className="mt-1 text-sm text-primary-foreground/80">
          {job.villageName}
          {job.fieldLabel ? ` · ${job.fieldLabel}` : ""}
        </p>
        <p className="mt-3 text-sm tabular-nums text-primary-foreground/85">
          {job.serviceName} · {job.machineName || "Machine TBC"} · {job.bookedAcres || "—"} ac
        </p>
        <p className="mt-1 text-xs text-primary-foreground/70">{formatWhen(job.scheduledDate)}</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          {call ? (
            <Button
              nativeButton={false}
              render={<a href={call} />}
              className={cn(tap, "bg-primary-foreground text-primary hover:bg-primary-foreground/90")}
            >
              <Phone className="size-4" />
              Call
            </Button>
          ) : (
            <Button disabled className={tap}>
              No phone
            </Button>
          )}
          {wa ? (
            <Button
              nativeButton={false}
              variant="outline"
              render={<a href={wa} target="_blank" rel="noreferrer" />}
              className={cn(tap, "border-primary-foreground/30 bg-transparent text-primary-foreground")}
            >
              <MessageCircle className="size-4" />
              WhatsApp
            </Button>
          ) : (
            <Button disabled variant="outline" className={cn(tap, "border-primary-foreground/30 text-primary-foreground")}>
              WhatsApp
            </Button>
          )}
        </div>
      </section>

      {ready ? (
        <section className="rounded-2xl border border-border/60 bg-canvas p-4 shadow-soft">
          <Label htmlFor="meter-start" className="flex items-center gap-1.5 text-sm">
            <Gauge className="size-4" /> Start hour meter
          </Label>
          <Input
            id="meter-start"
            className="mt-2 h-12 rounded-xl text-base tabular-nums"
            inputMode="decimal"
            type="number"
            step="0.1"
            value={meterStart}
            onChange={(e) => setMeterStart(e.target.value)}
            placeholder="e.g. 1240.5"
          />
          <Button
            className={cn(tap, "mt-3")}
            variant="harvest"
            disabled={busy}
            onClick={() => run(startWorkOrderRecord(job.id, Number(meterStart) || undefined), "Job started.")}
          >
            <Play className="size-4" />
            {job.status === "paused" ? "Resume job" : "Start job"}
          </Button>
        </section>
      ) : null}

      {live ? (
        <>
          <section className="rounded-2xl border border-border/60 bg-canvas p-4 shadow-soft">
            <p className="flex items-center gap-1.5 text-sm font-medium">
              <Droplets className="size-4" /> Diesel
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Logged so far: {fuelLiters} L</p>
            <Input
              className="mt-2 h-12 rounded-xl text-base tabular-nums"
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
              onClick={() =>
                run(
                  recordFuelRecord({ workOrderId: job.id, liters: Number(fuel) || 0, ratePerLiterInr: 95 }),
                  "Diesel logged.",
                )
              }
            >
              Log diesel
            </Button>
          </section>

          <section className="rounded-2xl border border-border/60 bg-canvas p-4 shadow-soft">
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
                  className="mt-1 h-12 rounded-xl text-base tabular-nums"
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
                  className="mt-1 h-12 rounded-xl text-base tabular-nums"
                  inputMode="numeric"
                  type="number"
                  min={0}
                  value={idle}
                  onChange={(e) => setIdle(e.target.value)}
                />
              </div>
            </div>
            <label className="mt-3 flex min-h-12 items-center gap-3 rounded-xl bg-muted/60 px-3 text-sm">
              <input
                type="checkbox"
                className="size-5 accent-[var(--primary)]"
                checked={disputed}
                onChange={(e) => setDisputed(e.target.checked)}
              />
              Farmer disagrees on area
            </label>
            <Button
              className={cn(tap, "mt-3")}
              variant="outline"
              disabled={busy}
              onClick={() =>
                run(
                  recordMeasurementRecord({
                    workOrderId: job.id,
                    areaAcres: Number(acres) || 0,
                    idleMinutes: Number(idle) || 0,
                    isDisputed: disputed,
                  }),
                  disputed ? "Dispute flagged for dispatch." : "Acres saved.",
                )
              }
            >
              Save measurement
            </Button>
          </section>

          <section className="rounded-2xl border border-border/60 bg-canvas p-4 shadow-soft">
            <p className="flex items-center gap-1.5 text-sm font-medium">
              <ShieldCheck className="size-4" /> Farmer confirmation
            </p>
            <Input
              className="mt-2 h-12 rounded-xl text-base"
              value={farmerName}
              onChange={(e) => setFarmerName(e.target.value)}
              autoComplete="name"
              aria-label="Farmer name"
            />
            <Button
              className={cn(tap, "mt-3")}
              variant="outline"
              disabled={busy || Boolean(job.farmerConfirmation)}
              onClick={() =>
                run(
                  confirmFarmerRecord({
                    workOrderId: job.id,
                    farmerName,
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

          <section className="rounded-2xl border border-border/60 bg-canvas p-4 shadow-soft">
            <Label htmlFor="meter-end" className="flex items-center gap-1.5 text-sm">
              <Gauge className="size-4" /> End hour meter
            </Label>
            <Input
              id="meter-end"
              className="mt-2 h-12 rounded-xl text-base tabular-nums"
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
              onClick={() =>
                run(
                  recordMeterRecord({
                    workOrderId: job.id,
                    readingType: "end",
                    engineHours: Number(meterEnd) || 0,
                  }),
                  "End meter saved.",
                )
              }
            >
              Save end meter
            </Button>
          </section>

          {job.status === "in_progress" ? (
            <div className="grid grid-cols-2 gap-2">
              <Button
                className={tap}
                variant="outline"
                disabled={busy}
                onClick={() => run(pauseWorkOrderRecord(job.id, "rain"), "Paused for rain.")}
              >
                <Pause className="size-4" />
                Rain
              </Button>
              <Button
                className={tap}
                variant="outline"
                disabled={busy}
                onClick={() =>
                  run(
                    pauseWorkOrderRecord(job.id, "breakdown"),
                    "Paused for breakdown and alert sent to mechanics.",
                  )
                }
              >
                <Pause className="size-4" />
                Breakdown
              </Button>
            </div>
          ) : null}

          <Button
            className={cn(tap, "h-14")}
            variant="harvest"
            disabled={busy || job.status === "disputed"}
            onClick={() => run(completeWorkOrderRecord(job.id), "Job completed.")}
          >
            <CheckCircle2 className="size-5" />
            Complete job
          </Button>
          {job.status === "disputed" ? (
            <p className="text-center text-sm text-destructive">Dispatch must resolve the acreage dispute before completion.</p>
          ) : (
            <p className="text-center text-xs text-muted-foreground">
              Needs acres, farmer confirmation, then complete.
            </p>
          )}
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
