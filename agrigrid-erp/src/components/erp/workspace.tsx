"use client";

import { cn } from "@/lib/utils";

/** Full-height operational page (control tower, machinery). Fills main below header. */
export function Workspace({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-h-0 flex-1 flex-col overflow-hidden bg-background",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Vertical stack for workspace sub-areas. */
export function WorkspaceBody({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-h-0 flex-1 flex-col gap-0", className)}>{children}</div>
  );
}