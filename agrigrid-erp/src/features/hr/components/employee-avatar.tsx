"use client";

import { cn } from "@/lib/utils";

type EmployeeAvatarProps = {
  name: string;
  src?: string;
  className?: string;
};

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function EmployeeAvatar({ name, src, className }: EmployeeAvatarProps) {
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        className={cn("size-10 shrink-0 rounded-xl object-cover ring-1 ring-primary/10", className)}
      />
    );
  }
  return (
    <span
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-semibold text-primary ring-1 ring-primary/10",
        className,
      )}
      aria-hidden
    >
      {initials(name) || "?"}
    </span>
  );
}