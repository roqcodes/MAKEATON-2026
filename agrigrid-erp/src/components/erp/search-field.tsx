"use client";

import * as React from "react";
import { Search, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { erpControlClass } from "@/components/erp/form-field";

type SearchFieldProps = Omit<React.ComponentProps<typeof Input>, "type"> & {
  onClear?: () => void;
};

export function SearchField({ className, value, onClear, ...props }: SearchFieldProps) {
  const hasValue = value !== undefined && value !== "";

  return (
    <div className="relative w-full">
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <Input
        type="search"
        value={value}
        className={cn(erpControlClass, "pl-9 pr-9", className)}
        {...props}
      />
      {hasValue && onClear ? (
        <button
          type="button"
          onClick={onClear}
          className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          aria-label="Clear search"
        >
          <X className="size-3.5" />
        </button>
      ) : null}
    </div>
  );
}