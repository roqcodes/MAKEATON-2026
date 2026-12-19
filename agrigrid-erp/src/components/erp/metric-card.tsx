"use client";

import type { LucideIcon } from "lucide-react";
import { motion } from "motion/react";

import { Stat, type StatTone } from "@/components/erp/stat";
import { cn } from "@/lib/utils";

type MetricCardProps = {
  label: string;
  value: string;
  hint?: string;
  icon?: LucideIcon;
  tone?: StatTone;
  trend?: { label: string; positive?: boolean };
  className?: string;
};

/** Legacy grid KPI — prefer `Stat` inside `StatStrip` on new screens. */
export function MetricCard({ label, value, hint, icon, tone, trend, className }: MetricCardProps) {
  return (
    <motion.div
      className={cn("min-w-0", className)}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
    >
      <Stat label={label} value={value} icon={icon} tone={tone} className="h-full w-full" />
      {hint || trend ? (
        <div className="mt-1.5 px-1 text-xs text-muted-foreground">
          {hint}
          {trend ? (
            <span
              className={cn(
                "ml-1 font-medium",
                trend.positive ? "text-success" : "text-destructive",
              )}
            >
              {trend.label}
            </span>
          ) : null}
        </div>
      ) : null}
    </motion.div>
  );
}