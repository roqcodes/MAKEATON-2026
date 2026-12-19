import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { OperationalStatus } from "@/lib/domain/status";

const statusStyles: Record<OperationalStatus, string> = {
  draft: "bg-muted text-muted-foreground",
  pending: "bg-warning/15 text-warning-foreground border-warning/30",
  scheduled: "bg-info/15 text-info border-info/30",
  in_progress: "bg-primary/10 text-primary border-primary/20",
  completed: "bg-success/15 text-success border-success/30",
  cancelled: "bg-muted text-muted-foreground",
  overdue: "bg-destructive/10 text-destructive border-destructive/30",
  disputed: "bg-warning/20 text-warning-foreground border-warning/40",
};

const statusLabels: Record<OperationalStatus, string> = {
  draft: "Draft",
  pending: "Pending",
  scheduled: "Scheduled",
  in_progress: "In progress",
  completed: "Completed",
  cancelled: "Cancelled",
  overdue: "Overdue",
  disputed: "Disputed",
};

export function StatusBadge({
  status,
  className,
}: {
  status: OperationalStatus;
  className?: string;
}) {
  return (
    <Badge variant="outline" className={cn("font-medium capitalize", statusStyles[status], className)}>
      {statusLabels[status]}
    </Badge>
  );
}