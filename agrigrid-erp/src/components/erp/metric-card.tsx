"use client";

import { motion } from "motion/react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type MetricCardProps = {
  label: string;
  value: string;
  hint?: string;
  trend?: { label: string; positive?: boolean };
  className?: string;
};

export function MetricCard({ label, value, hint, trend, className }: MetricCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
    >
      <Card className={cn("border-border/80 shadow-sm", className)}>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-1">
          <span className="tabular-nums text-2xl font-semibold tracking-tight">{value}</span>
          {hint ? <span className="text-xs text-muted-foreground">{hint}</span> : null}
          {trend ? (
            <span
              className={cn(
                "text-xs font-medium",
                trend.positive ? "text-success" : "text-destructive",
              )}
            >
              {trend.label}
            </span>
          ) : null}
        </CardContent>
      </Card>
    </motion.div>
  );
}