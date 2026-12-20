import { JobCard } from "@/components/ops/job-card";
import { loadOperatorWorkspace } from "@/lib/server/operator-load";

export default async function OpsJobsPage() {
  const snap = await loadOperatorWorkspace();
  const open = snap.jobs.filter((job) => !["completed", "cancelled"].includes(job.status));
  const done = snap.jobs.filter((job) => job.status === "completed");

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Jobs</h1>
        <p className="mt-1 text-sm text-muted-foreground">Only work assigned to you.</p>
      </header>

      {snap.error ? (
        <p className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {snap.error}
        </p>
      ) : null}

      <section className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Open ({open.length})</p>
        {open.length === 0 ? (
          <p className="rounded-2xl bg-canvas px-4 py-8 text-center text-sm text-muted-foreground shadow-soft">
            No open jobs.
          </p>
        ) : (
          open.map((job) => <JobCard key={job.id} job={job} />)
        )}
      </section>

      {done.length > 0 ? (
        <section className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Completed</p>
          {done.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </section>
      ) : null}
    </div>
  );
}
