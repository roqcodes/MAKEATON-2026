import { SlidersHorizontal } from "lucide-react";

import { cn } from "@/lib/utils";

type FilterBarProps = {
  children: React.ReactNode;
  className?: string;
  title?: string;
};

export function FilterBar({ children, className, title = "Search & filters" }: FilterBarProps) {
  return (
    <div
      className={cn(
        "min-w-0 max-w-full overflow-hidden rounded-2xl border border-border/60 bg-canvas p-4 shadow-soft md:p-5",
        className,
      )}
    >
      <div className="mb-4 flex items-center gap-2.5">
        <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <SlidersHorizontal className="size-4" aria-hidden />
        </span>
        <span className="font-display text-sm font-semibold tracking-tight">{title}</span>
      </div>
      <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
        {children}
      </div>
    </div>
  );
}

type FilterFieldProps = {
  label: string;
  children: React.ReactNode;
  className?: string;
};

export function FilterField({ label, children, className }: FilterFieldProps) {
  return (
    <div className={cn("flex min-w-0 flex-1 flex-col gap-2 sm:min-w-[8rem]", className)}>
      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      {children}
    </div>
  );
}

type FilterActionsProps = {
  children: React.ReactNode;
  className?: string;
};

export function FilterActions({ children, className }: FilterActionsProps) {
  return (
    <div
      className={cn(
        "flex w-full shrink-0 flex-wrap items-center gap-2 sm:ml-auto sm:w-auto sm:self-end",
        className,
      )}
    >
      {children}
    </div>
  );
}