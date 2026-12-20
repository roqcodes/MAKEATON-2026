import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";

import { JobWorkspace } from "@/components/ops/job-workspace";
import { loadOperatorWorkspace } from "@/lib/server/operator-load";

export const dynamic = "force-dynamic";

export default async function OpsJobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const snap = await loadOperatorWorkspace();
  const job = snap.jobs.find((item) => item.id === id);
  if (!job) notFound();

  return (
    <div className="space-y-4">
      <Link href="/ops/jobs" className="inline-flex items-center gap-1 text-sm font-medium text-primary">
        <ChevronLeft className="size-4" />
        Jobs
      </Link>
      <JobWorkspace job={job} fuelLiters={snap.fuelLitersByJob[job.id] ?? 0} />
    </div>
  );
}
