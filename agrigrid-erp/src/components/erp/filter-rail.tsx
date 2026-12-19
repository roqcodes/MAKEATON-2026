import { cn } from "@/lib/utils";

type FilterRailProps = {
  title?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
};

export function FilterRail({ title = "Filter", children, footer, className }: FilterRailProps) {
  return (
    <div className={cn("flex h-full min-h-0 flex-col", className)}>
      <div className="shrink-0 border-b border-border/50 px-4 pb-3 pt-4">
        <h2 className="font-display text-sm font-semibold tracking-tight">{title}</h2>
      </div>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-3">{children}</div>
      {footer ? (
        <div className="shrink-0 border-t border-border/60 px-4 py-3">{footer}</div>
      ) : null}
    </div>
  );
}

export function FilterSection({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2.5">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      {children}
    </div>
  );
}