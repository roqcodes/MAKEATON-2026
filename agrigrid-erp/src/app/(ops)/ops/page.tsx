import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { JobCard } from "@/components/ops/job-card";
import { greetingFor, isSameDay } from "@/lib/ops/format";
import { loadOperatorWorkspace } from "@/lib/server/operator-load";

export default async function OpsTodayPage() {
  const snap = await loadOperatorWorkspace();
  const name = snap.profile?.displayName ?? snap.session?.displayName ?? "Operator";
  const active = snap.jobs.find((job) => job.status === "in_progress" || job.status === "paused" || job.status === "disputed");
  const today = snap.jobs.filter(
    (job) => job.id !== active?.id && (job.status === "scheduled" || isSameDay(job.scheduledDate)),
  );
  const upcoming = snap.jobs.filter(
    (job) => job.status === "scheduled" && !today.some((item) => item.id === job.id) && job.id !== active?.id,
  );

  return (
    <div className="space-y-5">
      <header>
        <p className="text-sm text-muted-foreground">{greetingFor()}</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight">{name}</h1>
        <p className="mt-1 text-sm text-muted-foreground">Your assigned field jobs for today.</p>
      </header>

      {snap.error ? (
        <p className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {snap.error}
        </p>
      ) : null}

      {active ? (
        <section className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Now</p>
          <JobCard job={active} />
        </section>
      ) : null}

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Today</p>
          <Link href="/ops/jobs" className="inline-flex items-center gap-1 text-sm font-medium text-primary">
            All jobs <ArrowRight className="size-3.5" />
          </Link>
        </div>
        {today.length === 0 && !active ? (
          <div className="rounded-2xl border border-dashed border-border bg-canvas px-4 py-10 text-center">
            <p className="font-medium">No job on the board yet</p>
            <p className="mt-1 text-sm text-muted-foreground">Dispatch will assign your next field here.</p>
          </div>
        ) : (
          today.map((job) => <JobCard key={job.id} job={job} />)
        )}
      </section>

      {upcoming.length > 0 ? (
        <section className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Coming up</p>
          {upcoming.slice(0, 4).map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </section>
      ) : null}
    </div>
  );
}
