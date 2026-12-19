import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function QueuePositionBadge({
  position,
  className,
}: {
  position?: number;
  className?: string;
}) {
  if (!position) return <span className="text-xs text-muted-foreground">—</span>;
  return (
    <Badge
      variant="outline"
      className={cn(
        "tabular-nums font-semibold",
        position === 1
          ? "border-primary/40 bg-primary/10 text-primary"
          : "border-info/30 bg-info/10 text-info",
        className,
      )}
    >
      #{position}
    </Badge>
  );
}
