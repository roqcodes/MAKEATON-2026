"use client";

import type { LucideIcon } from "lucide-react";
import { BarChart3 } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

import { cn } from "@/lib/utils";

export type StatTone = "default" | "success" | "warning" | "danger" | "info";

const toneIconBg: Record<StatTone, string> = {
  default: "bg-primary/10 text-primary",
  success: "bg-success/15 text-success",
  warning: "bg-warning/20 text-warning-foreground",
  danger: "bg-destructive/10 text-destructive",
  info: "bg-info/15 text-info",
};

type StatProps = {
  label: string;
  value: string;
  icon?: LucideIcon;
  tone?: StatTone;
  trend?: "up" | "down" | "neutral";
  className?: string;
  compact?: boolean;
};

export function Stat({
  label,
  value,
  icon: Icon,
  tone = "default",
  className,
  compact,
}: StatProps) {
  const reduceMotion = useReducedMotion();
  const IconVisual = Icon ?? BarChart3;

  return (
    <div
      className={cn(
        "flex min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-border/60 bg-canvas shadow-soft sm:gap-3",
        compact ? "px-3 py-2.5" : "px-3 py-2.5 sm:px-4 sm:py-3",
        className,
      )}
    >
      <span
        className={cn(
          "flex shrink-0 items-center justify-center rounded-xl",
          compact ? "size-9" : "size-10",
          toneIconBg[tone],
        )}
      >
        <IconVisual className={compact ? "size-4" : "size-[1.125rem]"} strokeWidth={2} aria-hidden />
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        <motion.span
          key={value}
          initial={reduceMotion ? false : { opacity: 0.6, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className={cn(
            "tabular-nums font-semibold tracking-tight text-foreground",
            compact ? "text-base md:text-lg" : "text-base sm:text-lg md:text-xl",
          )}
        >
          {value}
        </motion.span>
      </div>
    </div>
  );
}

type StatStripProps = {
  children: React.ReactNode;
  className?: string;
  /** Horizontal scroll on narrow viewports; prevents KPI label truncation. */
  scroll?: boolean;
};

export function StatStrip({ children, className, scroll }: StatStripProps) {
  return (
    <div
      className={cn(
        "flex min-w-0 max-w-full items-stretch gap-2 rounded-xl border border-border/60 bg-canvas p-2 shadow-soft md:gap-2.5 md:p-2.5",
        scroll
          ? "erp-scroll-x flex-nowrap [&>*]:min-w-[8.5rem] [&>*]:shrink-0 [&>*]:flex-none"
          : "flex-wrap",
        className,
      )}
    >
      {children}
    </div>
  );
}