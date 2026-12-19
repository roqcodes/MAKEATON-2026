import { cn } from "@/lib/utils";

export type TimelineItem = {
  id: string;
  title: string;
  meta?: string;
  time?: string;
  tone?: "default" | "warning" | "success";
};

type ResourceTimelineProps = {
  items: TimelineItem[];
  className?: string;
};

export function ResourceTimeline({ items, className }: ResourceTimelineProps) {
  if (items.length === 0) {
    return <p className="px-1 text-xs text-muted-foreground">Nothing scheduled.</p>;
  }

  return (
    <ul className={cn("space-y-0", className)}>
      {items.map((item, i) => (
        <li key={item.id} className="relative flex gap-3 pb-4 last:pb-0">
          {i < items.length - 1 ? (
            <span
              className="absolute left-[5px] top-3 h-[calc(100%-0.25rem)] w-px bg-border"
              aria-hidden
            />
          ) : null}
          <span
            className={cn(
              "relative z-[1] mt-1 size-2.5 shrink-0 rounded-full ring-2 ring-canvas",
              item.tone === "warning" && "bg-warning",
              item.tone === "success" && "bg-success",
              (!item.tone || item.tone === "default") && "bg-primary/70",
            )}
          />
          <div className="min-w-0 flex-1 pt-0">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-medium leading-snug">{item.title}</p>
              {item.time ? (
                <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                  {item.time}
                </span>
              ) : null}
            </div>
            {item.meta ? (
              <p className="mt-0.5 text-xs text-muted-foreground">{item.meta}</p>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}