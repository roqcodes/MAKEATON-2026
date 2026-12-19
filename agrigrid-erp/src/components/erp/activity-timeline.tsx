import { formatDistanceToNow } from "date-fns";

import { cn } from "@/lib/utils";

export type TimelineItem = {
  id: string;
  title: string;
  description?: string | null;
  timestamp: string;
  tone?: "default" | "success" | "warning";
};

type ActivityTimelineProps = {
  items: TimelineItem[];
  emptyLabel?: string;
  className?: string;
};

export function ActivityTimeline({ items, emptyLabel = "No activity yet.", className }: ActivityTimelineProps) {
  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">{emptyLabel}</p>;
  }

  return (
    <ol className={cn("relative flex flex-col gap-4 border-l border-border pl-4", className)}>
      {items.map((item) => (
        <li key={item.id} className="relative">
          <span
            className={cn(
              "absolute -left-[1.3rem] top-1 size-2.5 rounded-full border-2 border-background bg-primary",
              item.tone === "success" && "bg-success",
              item.tone === "warning" && "bg-warning",
            )}
          />
          <div className="flex flex-col gap-0.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-sm font-medium">{item.title}</span>
              <time className="text-xs text-muted-foreground tabular-nums">
                {formatDistanceToNow(new Date(item.timestamp), { addSuffix: true })}
              </time>
            </div>
            {item.description ? (
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{item.description}</p>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}