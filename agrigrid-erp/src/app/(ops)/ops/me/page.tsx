import { loadOperatorWorkspace } from "@/lib/server/operator-load";

import { OperatorProfileForm } from "./profile-form";

export default async function OpsMePage() {
  const snap = await loadOperatorWorkspace();

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight">You</h1>
        <p className="mt-1 text-sm text-muted-foreground">Profile, skills, and leave for dispatch.</p>
      </header>
      <OperatorProfileForm
        name={snap.profile?.displayName ?? snap.session?.displayName ?? "Operator"}
        email={snap.session?.email ?? ""}
        phone={snap.session?.phone ?? ""}
        skills={snap.profile?.skills ?? []}
        rateInr={snap.profile?.hourlyRateInr ?? 0}
        operatorId={snap.session?.operatorId ?? ""}
        leave={snap.leave}
      />
    </div>
  );
}
