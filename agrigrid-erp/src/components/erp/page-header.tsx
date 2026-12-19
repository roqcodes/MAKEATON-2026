import { cn } from "@/lib/utils";

type PageHeaderProps = {
  title: string;
  /** @deprecated subtitles removed from UI — kept for API compat, ignored */
  description?: string;
  crumbs?: { label: string; href?: string }[];
  actions?: React.ReactNode;
  className?: string;
  meta?: React.ReactNode;
  /** Inline controls on the same row as the title (e.g. view tabs). */
  toolbar?: React.ReactNode;
};

export function PageBody({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn("erp-page-body", className)}>{children}</div>;
}

export function PageHeader({ title, actions, className, meta, toolbar }: PageHeaderProps) {
  return (
    <div
      className={cn(
        "flex min-w-0 shrink-0 flex-col gap-2.5 overflow-hidden border-b border-border/60 bg-canvas px-3 py-3 sm:px-4 md:flex-row md:items-center md:justify-between md:px-5 md:py-3.5",
        className,
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 sm:gap-x-4">
          <h1 className="min-w-0 truncate font-display text-xl font-semibold tracking-tight text-foreground sm:text-2xl md:text-[1.65rem]">
            {title}
          </h1>
          {toolbar ? (
            <div className="flex max-w-full shrink-0 items-center overflow-x-auto">{toolbar}</div>
          ) : null}
        </div>
        {meta ? <div className="mt-1.5 min-w-0">{meta}</div> : null}
      </div>
      {actions ? (
        <div className="flex min-w-0 shrink-0 flex-wrap items-center justify-start gap-2 md:justify-end">
          {actions}
        </div>
      ) : null}
    </div>
  );
}