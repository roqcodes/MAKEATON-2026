"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type SortOption<T> = {
  value: string;
  label: string;
  compare: (a: T, b: T) => number;
};

export type FilterOption = {
  value: string;
  label: string;
};

export type UseTableControlsOptions<T> = {
  items: T[];
  searchText: (item: T) => string;
  filterValue?: (item: T) => string;
  sortOptions?: SortOption<T>[];
  defaultSort?: string;
  defaultPageSize?: number;
};

export type TableControls<T> = {
  query: string;
  setQuery: (q: string) => void;
  filter: string;
  setFilter: (f: string) => void;
  sort: string;
  setSort: (s: string) => void;
  sortDir: "asc" | "desc";
  toggleSortDir: () => void;
  page: number;
  setPage: (p: number) => void;
  pageSize: number;
  setPageSize: (s: number) => void;
  totalItems: number;
  filteredItems: T[];
  pageItems: T[];
  totalPages: number;
  reset: () => void;
  hasActiveFilters: boolean;
};

export function useTableControls<T>({
  items,
  searchText,
  filterValue,
  sortOptions = [],
  defaultSort,
  defaultPageSize = 10,
}: UseTableControlsOptions<T>): TableControls<T> {
  const [query, setQuery] = React.useState("");
  const [filter, setFilter] = React.useState("all");
  const [sort, setSort] = React.useState(defaultSort ?? sortOptions[0]?.value ?? "");
  const [sortDir, setSortDir] = React.useState<"asc" | "desc">("asc");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(defaultPageSize);

  const filteredItems = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    let result = items.filter((item) => {
      if (filter !== "all" && filterValue && filterValue(item) !== filter) return false;
      if (q && !searchText(item).toLowerCase().includes(q)) return false;
      return true;
    });

    const activeSort = sortOptions.find((o) => o.value === sort);
    if (activeSort) {
      result = [...result].sort((a, b) => {
        const cmp = activeSort.compare(a, b);
        return sortDir === "asc" ? cmp : -cmp;
      });
    }
    return result;
  }, [items, query, filter, sort, sortDir, searchText, filterValue, sortOptions]);

  const totalItems = filteredItems.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);

  React.useEffect(() => {
    if (page !== safePage) setPage(safePage);
  }, [page, safePage]);

  const pageItems = React.useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredItems.slice(start, start + pageSize);
  }, [filteredItems, safePage, pageSize]);

  const handleSetQuery = React.useCallback((q: string) => {
    setQuery(q);
    setPage(1);
  }, []);

  const handleSetFilter = React.useCallback((f: string) => {
    setFilter(f);
    setPage(1);
  }, []);

  const handleSetSort = React.useCallback((s: string) => {
    setSort(s);
    setPage(1);
  }, []);

  const handleSetPageSize = React.useCallback((s: number) => {
    setPageSize(s);
    setPage(1);
  }, []);

  const toggleSortDir = React.useCallback(() => {
    setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    setPage(1);
  }, []);

  const reset = React.useCallback(() => {
    setQuery("");
    setFilter("all");
    setSort(defaultSort ?? sortOptions[0]?.value ?? "");
    setSortDir("asc");
    setPage(1);
  }, [defaultSort, sortOptions]);

  return {
    query,
    setQuery: handleSetQuery,
    filter,
    setFilter: handleSetFilter,
    sort,
    setSort: handleSetSort,
    sortDir,
    toggleSortDir,
    page: safePage,
    setPage,
    pageSize,
    setPageSize: handleSetPageSize,
    totalItems,
    filteredItems,
    pageItems,
    totalPages,
    reset,
    hasActiveFilters: Boolean(query.trim()) || filter !== "all",
  };
}

type TableControlsBarProps<T> = {
  controls: TableControls<T>;
  placeholder?: string;
  filterLabel?: string;
  filterOptions?: FilterOption[];
  sortOptions?: SortOption<T>[];
  className?: string;
};

export function TableControlsBar<T>({
  controls,
  placeholder = "Search…",
  filterLabel = "Status",
  filterOptions,
  sortOptions,
  className,
}: TableControlsBarProps<T>) {
  const activeFilterLabel =
    controls.filter === "all"
      ? `All ${filterLabel.toLowerCase()}`
      : (filterOptions?.find((o) => o.value === controls.filter)?.label ?? controls.filter);
  const activeSortLabel =
    sortOptions?.find((o) => o.value === controls.sort)?.label ?? "Sort";

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2",
        className,
      )}
    >
      <div className="relative min-w-[200px] flex-1 max-w-sm">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={controls.query}
          onChange={(e) => controls.setQuery(e.target.value)}
          placeholder={placeholder}
          className="h-8 pl-8 pr-7 text-xs"
        />
        {controls.query ? (
          <button
            type="button"
            onClick={() => controls.setQuery("")}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        ) : null}
      </div>

      {filterOptions && filterOptions.length > 0 ? (
        <Select value={controls.filter} onValueChange={(v) => v && controls.setFilter(v)}>
          <SelectTrigger className="h-8 w-auto min-w-[130px] text-xs">
            <SelectValue>{activeFilterLabel}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All {filterLabel.toLowerCase()}</SelectItem>
            {filterOptions.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}

      {sortOptions && sortOptions.length > 0 ? (
        <div className="flex items-center gap-1">
          <Select value={controls.sort} onValueChange={(v) => v && controls.setSort(v)}>
            <SelectTrigger className="h-8 w-auto min-w-[130px] text-xs">
              <SelectValue>{activeSortLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {sortOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            className="h-8 w-8"
            onClick={controls.toggleSortDir}
            title={controls.sortDir === "asc" ? "Ascending — click for descending" : "Descending — click for ascending"}
            aria-label="Toggle sort direction"
          >
            {controls.sortDir === "asc" ? (
              <ArrowUp className="size-3.5" />
            ) : controls.sortDir === "desc" ? (
              <ArrowDown className="size-3.5" />
            ) : (
              <ArrowUpDown className="size-3.5" />
            )}
          </Button>
        </div>
      ) : null}

      {controls.hasActiveFilters ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
          onClick={controls.reset}
        >
          <X className="mr-1 size-3" />
          Reset
        </Button>
      ) : null}
    </div>
  );
}

type TablePaginationProps<T> = {
  controls: TableControls<T>;
  pageSizes?: number[];
  className?: string;
};

export function TablePagination<T>({
  controls,
  pageSizes = [10, 20, 50],
  className,
}: TablePaginationProps<T>) {
  const start = controls.totalItems === 0 ? 0 : (controls.page - 1) * controls.pageSize + 1;
  const end = Math.min(controls.page * controls.pageSize, controls.totalItems);

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground",
        className,
      )}
    >
      <span className="tabular-nums">
        Showing <span className="font-medium text-foreground">{start}</span>–
        <span className="font-medium text-foreground">{end}</span> of{" "}
        <span className="font-medium text-foreground">{controls.totalItems}</span>
      </span>

      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5">
          <span>Rows</span>
          <Select
            value={String(controls.pageSize)}
            onValueChange={(v) => v && controls.setPageSize(Number(v))}
          >
            <SelectTrigger className="h-7 w-[64px] text-xs">
              <SelectValue>{String(controls.pageSize)}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {pageSizes.map((s) => (
                <SelectItem key={s} value={String(s)}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            className="h-7 w-7"
            disabled={controls.page <= 1}
            onClick={() => controls.setPage(controls.page - 1)}
            aria-label="Previous page"
          >
            <ChevronLeft className="size-3.5" />
          </Button>
          <span className="min-w-[68px] text-center tabular-nums">
            Page <span className="font-medium text-foreground">{controls.page}</span> /{" "}
            {controls.totalPages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            className="h-7 w-7"
            disabled={controls.page >= controls.totalPages}
            onClick={() => controls.setPage(controls.page + 1)}
            aria-label="Next page"
          >
            <ChevronRight className="size-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
