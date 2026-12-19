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
        "flex min-w-0 shrink-0 flex-col gap-2 overflow-hidden border-b border-border/60 bg-canvas px-4 py-3 md:flex-row md:items-center md:justify-between md:px-5 md:py-3.5",
        className,
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
          <h1 className="truncate font-display text-2xl font-semibold tracking-tight text-foreground md:text-[1.65rem]">
            {title}
          </h1>
          {toolbar ? <div className="flex shrink-0 items-center">{toolbar}</div> : null}
        </div>
        {meta ? <div className="mt-1.5">{meta}</div> : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">{actions}</div>
      ) : null}
    </div>
  );
}