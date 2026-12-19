"use client";

import { CalendarCheck } from "lucide-react";
import { notFound } from "next/navigation";

import { EmptyState } from "@/components/erp/empty-state";
import { MetricCard } from "@/components/erp/metric-card";
import { PageHeader } from "@/components/erp/page-header";
import { StatusBadge } from "@/components/erp/status-badge";
import { QueuePositionBadge } from "@/features/bookings/components/queue-position-badge";
import { FleetStatusCard } from "@/features/fleet/components/fleet-status-card";
import { ConflictAlert } from "@/features/scheduling/components/conflict-alert";

export default function DevComponentsPage() {
  if (process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_AGRIGRID_DEMO_MODE !== "true") {
    notFound();
  }

  return (
    <div className="flex flex-1 flex-col bg-canvas">
      <PageHeader
        title="Component showcase"
        description="Shared ERP components across Phases 00–07 (dev-only gate)."
        crumbs={[{ label: "Dev" }, { label: "Components" }]}
      />
      <div className="flex-1 space-y-6 p-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <MetricCard
            icon={CalendarCheck}
            label="Active bookings"
            value="24"
            trend={{ label: "+12%", positive: true }}
          />
          <FleetStatusCard label="Tractors" count={8} subtitle="Dharti fleet spec" tone="success" />
          <FleetStatusCard label="Down" count={1} subtitle="Mechanic alerted" tone="danger" />
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-card p-4">
          <StatusBadge status="draft" />
          <StatusBadge status="pending" />
          <StatusBadge status="scheduled" />
          <StatusBadge status="in_progress" />
          <StatusBadge status="completed" />
          <StatusBadge status="overdue" />
          <StatusBadge status="disputed" />
          <QueuePositionBadge position={1} />
          <QueuePositionBadge position={2} />
        </div>

        <ConflictAlert message="Tractor T-01 conflicts with BK-1044 (including 35 min travel buffer)." />

        <EmptyState
          title="No pending disputes"
          description="All farmer confirmations have been verified before invoice issuance."
        />
      </div>
    </div>
  );
}
