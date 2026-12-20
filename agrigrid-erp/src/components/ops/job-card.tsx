import Link from "next/link";
import { ChevronRight, MapPin, Tractor } from "lucide-react";

import { jobStatusLabel, formatWhen } from "@/lib/ops/format";
import type { WorkOrder } from "@/lib/domain/operations";
import { cn } from "@/lib/utils";

const tone: Record<string, string> = {
  scheduled: "bg-info/15 text-info",
  in_progress: "bg-harvest/15 text-harvest",
  paused: "bg-warning/20 text-warning-foreground",
  disputed: "bg-destructive/10 text-destructive",
  completed: "bg-success/15 text-success",
  cancelled: "bg-muted text-muted-foreground",
  draft: "bg-muted text-muted-foreground",
};

export function JobCard({ job }: { job: WorkOrder }) {
  return (
    <Link
      href={`/ops/jobs/${job.id}`}
      className="block rounded-2xl border border-border/60 bg-canvas p-4 shadow-soft transition-transform active:scale-[0.99]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-base font-semibold tracking-tight">{job.customerName || "Farmer"}</p>
          <p className="mt-0.5 flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="size-3.5" />
            <span className="truncate">
              {job.villageName}
              {job.fieldLabel ? ` · ${job.fieldLabel}` : ""}
            </span>
          </p>
        </div>
        <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold", tone[job.status])}>
          {jobStatusLabel(job.status)}
        </span>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 text-sm">
        <p className="flex min-w-0 items-center gap-1.5 text-foreground">
          <Tractor className="size-4 shrink-0 text-muted-foreground" />
          <span className="truncate">{job.serviceName}</span>
        </p>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
      </div>
      <p className="mt-2 text-xs tabular-nums text-muted-foreground">
        {job.workOrderNo} · {job.bookedAcres ? `${job.bookedAcres} ac` : "Area TBC"} · {formatWhen(job.scheduledDate)}
      </p>
    </Link>
  );
}
