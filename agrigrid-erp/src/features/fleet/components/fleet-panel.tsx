import { cn } from "@/lib/utils";

type FleetPanelProps = {
  title?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  flushBody?: boolean;
};

export function FleetPanel({ title, action, children, className, flushBody }: FleetPanelProps) {
  return (
    <section
      className={cn("rounded-2xl border border-border/60 bg-canvas shadow-soft", className)}
    >
      {title ? (
        <div className="flex items-center justify-between gap-2 border-b border-border/60 px-3 py-2.5 md:px-4">
          <h2 className="font-display text-[15px] font-semibold tracking-tight">{title}</h2>
          {action}
        </div>
      ) : null}
      <div className={cn(!flushBody && "p-3 md:p-4")}>{children}</div>
    </section>
  );
}