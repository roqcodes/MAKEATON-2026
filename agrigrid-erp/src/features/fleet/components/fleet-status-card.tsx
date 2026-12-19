"use client";

import type { LucideIcon } from "lucide-react";
import { Activity } from "lucide-react";

import { Stat, type StatTone } from "@/components/erp/stat";
import { Badge } from "@/components/ui/badge";
import type { AssetStatus } from "@/lib/domain/status";
import { cn } from "@/lib/utils";

const statusBadgeStyles: Record<AssetStatus, string> = {
  available: "bg-success/15 text-success border-success/30",
  allocated: "bg-info/15 text-info border-info/30",
  in_service: "bg-primary/10 text-primary border-primary/20",
  maintenance: "bg-warning/15 text-warning-foreground border-warning/30",
  breakdown: "bg-destructive/10 text-destructive border-destructive/30",
  retired: "bg-muted text-muted-foreground",
};

const statusLabels: Record<AssetStatus, string> = {
  available: "Available",
  allocated: "Allocated",
  in_service: "In service",
  maintenance: "Maintenance",
  breakdown: "Down",
  retired: "Retired",
};

export function AssetStatusBadge({
  status,
  className,
}: {
  status: AssetStatus;
  className?: string;
}) {
  return (
    <Badge variant="outline" className={cn("font-medium", statusBadgeStyles[status], className)}>
      {statusLabels[status]}
    </Badge>
  );
}

type FleetStatusCardProps = {
  label: string;
  count: number;
  subtitle?: string;
  tone?: "default" | "success" | "warning" | "danger";
  icon?: LucideIcon;
};

const toneMap: Record<NonNullable<FleetStatusCardProps["tone"]>, StatTone> = {
  default: "default",
  success: "success",
  warning: "warning",
  danger: "danger",
};

export function FleetStatusCard({
  label,
  count,
  subtitle,
  tone = "default",
  icon = Activity,
}: FleetStatusCardProps) {
  return (
    <div className="min-w-0">
      <Stat
        compact
        icon={icon}
        tone={toneMap[tone]}
        label={label}
        value={String(count)}
        className="h-full w-full"
      />
      {subtitle ? <p className="mt-1.5 px-1 text-xs text-muted-foreground">{subtitle}</p> : null}
    </div>
  );
}