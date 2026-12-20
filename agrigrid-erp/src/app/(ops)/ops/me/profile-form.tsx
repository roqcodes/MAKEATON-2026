"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatWhen } from "@/lib/ops/format";
import { addOperatorLeaveRecord } from "@/lib/server/workspace-mutate";
import { createClient } from "@/lib/supabase/client";

export function OperatorProfileForm({
  name,
  email,
  phone,
  skills,
  rateInr,
  operatorId,
  leave,
}: {
  name: string;
  email: string;
  phone: string;
  skills: string[];
  rateInr: number;
  operatorId: string;
  leave: { id: string; startsAt: string; endsAt: string; reason: string }[];
}) {
  const router = useRouter();
  const [start, setStart] = React.useState("");
  const [end, setEnd] = React.useState("");
  const [reason, setReason] = React.useState("Personal leave");
  const [busy, setBusy] = React.useState(false);

  async function requestLeave(e: React.FormEvent) {
    e.preventDefault();
    if (!operatorId) {
      toast.error("Operator profile is not linked yet.");
      return;
    }
    setBusy(true);
    const res = await addOperatorLeaveRecord({
      operatorId,
      startsAt: new Date(start).toISOString(),
      endsAt: new Date(end).toISOString(),
      reason,
    });
    setBusy(false);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    toast.success("Leave sent to dispatch.");
    router.refresh();
  }

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-border/60 bg-canvas p-4 shadow-soft">
        <p className="font-display text-xl font-semibold tracking-tight">{name}</p>
        <p className="mt-1 text-sm text-muted-foreground">{email || "No email"}</p>
        <p className="text-sm text-muted-foreground">{phone || "No phone"}</p>
        <p className="mt-3 text-sm tabular-nums">Rate {rateInr ? `₹${rateInr}/hr` : "set by office"}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {skills.length === 0 ? (
            <span className="text-sm text-muted-foreground">Skills will appear after onboarding.</span>
          ) : (
            skills.map((skill) => (
              <span key={skill} className="rounded-full bg-accent px-2.5 py-1 text-xs font-medium capitalize">
                {skill.replace("-", " ")}
              </span>
            ))
          )}
        </div>
      </section>

      <form onSubmit={requestLeave} className="space-y-3 rounded-2xl border border-border/60 bg-canvas p-4 shadow-soft">
        <p className="font-medium">Request leave</p>
        <div>
          <Label htmlFor="leave-start">From</Label>
          <Input
            id="leave-start"
            className="mt-1 h-12 rounded-xl"
            type="datetime-local"
            required
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="leave-end">Until</Label>
          <Input
            id="leave-end"
            className="mt-1 h-12 rounded-xl"
            type="datetime-local"
            required
            value={end}
            onChange={(e) => setEnd(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="leave-reason">Reason</Label>
          <Input
            id="leave-reason"
            className="mt-1 h-12 rounded-xl"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
        <Button type="submit" className="h-12 w-full rounded-2xl text-base" disabled={busy}>
          Send to dispatch
        </Button>
      </form>

      {leave.length > 0 ? (
        <section className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Leave on file</p>
          {leave.map((block) => (
            <div key={block.id} className="rounded-2xl bg-canvas px-4 py-3 text-sm shadow-soft">
              <p className="font-medium">{block.reason}</p>
              <p className="text-xs text-muted-foreground">
                {formatWhen(block.startsAt)} → {formatWhen(block.endsAt)}
              </p>
            </div>
          ))}
        </section>
      ) : null}

      <Button type="button" variant="outline" className="h-12 w-full rounded-2xl text-base" onClick={() => void signOut()}>
        Sign out
      </Button>
    </div>
  );
}
