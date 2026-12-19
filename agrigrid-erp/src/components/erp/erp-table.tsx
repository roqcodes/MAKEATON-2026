import { ErpTableScrollContext } from "@/lib/erp-table-scroll-context";
import { cn } from "@/lib/utils";

type ErpTableProps = {
  children: React.ReactNode;
  className?: string;
  /** Table + empty states that need full padding (no inner scroll chrome) */
  flush?: boolean;
};

/** Consistent table shell: acrylic panel, rounded-2xl, soft shadow, horizontal scroll. */
export function ErpTable({ children, className, flush }: ErpTableProps) {
  return (
    <div
      className={cn(
        "min-w-0 max-w-full overflow-hidden rounded-xl border border-border/60 bg-canvas shadow-soft",
        className,
      )}
    >
      <ErpTableScrollContext.Provider value={true}>
        <div
          className={cn(
            "min-w-0 max-w-full overflow-x-auto overscroll-x-contain",
            !flush && "[&_[data-slot=table]]:min-w-max",
          )}
        >
          {children}
        </div>
      </ErpTableScrollContext.Provider>
    </div>
  );
}

export { tableCellTruncate } from "@/lib/erp-table-scroll-context";