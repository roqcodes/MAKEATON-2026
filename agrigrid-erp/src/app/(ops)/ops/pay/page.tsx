import { formatPaise } from "@/lib/domain/finance";
import { loadOperatorWorkspace } from "@/lib/server/operator-load";

export default async function OpsPayPage() {
  const snap = await loadOperatorWorkspace();
  const pending = snap.timeEntries.filter((row) => row.status !== "paid");
  const paid = snap.timeEntries.filter((row) => row.status === "paid");
  const pendingTotal = pending.reduce((sum, row) => sum + row.totalPaise, 0);
  const hours = snap.timeEntries.reduce((sum, row) => sum + row.hoursHundredths, 0) / 100;

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight">Pay</h1>
        <p className="mt-1 text-sm text-muted-foreground">Hours from completed jobs. Accounts settles payouts.</p>
      </header>

      <section className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-primary p-4 text-primary-foreground shadow-float">
          <p className="text-xs uppercase tracking-wider text-primary-foreground/70">Pending</p>
          <p className="mt-2 font-display text-2xl font-semibold tabular-nums">{formatPaise(pendingTotal)}</p>
        </div>
        <div className="rounded-2xl border border-border/60 bg-canvas p-4 shadow-soft">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Hours</p>
          <p className="mt-2 font-display text-2xl font-semibold tabular-nums">{hours.toFixed(1)}</p>
        </div>
      </section>

      <section className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Entries</p>
        {snap.timeEntries.length === 0 ? (
          <p className="rounded-2xl bg-canvas px-4 py-8 text-center text-sm text-muted-foreground shadow-soft">
            Complete a job to start earning hours.
          </p>
        ) : (
          <ul className="space-y-2">
            {snap.timeEntries.map((row) => (
              <li key={row.id} className="flex items-center justify-between rounded-2xl bg-canvas px-4 py-3 shadow-soft">
                <div>
                  <p className="font-medium">{row.workOrderRef || "Job"}</p>
                  <p className="text-xs capitalize text-muted-foreground">
                    {(row.hoursHundredths / 100).toFixed(1)} h · {row.status}
                  </p>
                </div>
                <p className="tabular-nums font-semibold">{formatPaise(row.totalPaise)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {paid.length > 0 ? (
        <p className="text-center text-xs text-muted-foreground">{paid.length} entries already paid.</p>
      ) : null}
    </div>
  );
}
