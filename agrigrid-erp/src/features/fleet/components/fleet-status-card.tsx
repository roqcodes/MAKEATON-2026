"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
};

export function FleetStatusCard({
  label,
  count,
  subtitle,
  tone = "default",
}: FleetStatusCardProps) {
  const accent =
    tone === "success"
      ? "text-success"
      : tone === "warning"
        ? "text-warning-foreground"
        : tone === "danger"
          ? "text-destructive"
          : "text-foreground";

  return (
    <Card className="border-border/80 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        <span className={cn("tabular-nums text-2xl font-semibold tracking-tight", accent)}>
          {count}
        </span>
        {subtitle ? <span className="text-xs text-muted-foreground">{subtitle}</span> : null}
      </CardContent>
    </Card>
  );
}
