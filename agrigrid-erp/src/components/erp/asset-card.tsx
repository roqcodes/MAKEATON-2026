"use client";

import Image from "next/image";
import * as React from "react";
import { motion } from "motion/react";

import { AssetStatusBadge } from "@/features/fleet/components/fleet-status-card";
import type { AssetStatus } from "@/lib/domain/status";
import { cn } from "@/lib/utils";

type AssetCardProps = {
  id: string;
  name: string;
  subtitle: string;
  imageSrc: string;
  status: AssetStatus;
  metricLabel: string;
  metricValue: string;
  selected?: boolean;
  onSelect?: () => void;
  className?: string;
};

export function AssetCard({
  name,
  subtitle,
  imageSrc,
  status,
  metricLabel,
  metricValue,
  selected,
  onSelect,
  className,
}: AssetCardProps) {
  const [imgError, setImgError] = React.useState(false);

  return (
    <motion.button
      type="button"
      layout
      onClick={onSelect}
      className={cn(
        "group relative flex w-full flex-col overflow-hidden rounded-2xl border border-border/60 bg-canvas text-left shadow-soft transition-shadow hover:shadow-float focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        selected && "ring-2 ring-primary ring-offset-2 ring-offset-canvas",
        className,
      )}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface">
        {!imgError ? (
          <Image
            src={imageSrc}
            alt=""
            fill
            sizes="(max-width: 768px) 50vw, 280px"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-accent to-muted" />
        )}
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/35 to-transparent" />
        <div className="absolute left-3 top-3">
          <AssetStatusBadge status={status} />
        </div>
      </div>
      <div className="flex items-end justify-between gap-2 px-3.5 py-3">
        <div className="min-w-0">
          <p className="truncate font-semibold tracking-tight">{name}</p>
          <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{metricLabel}</p>
          <p className="tabular-nums text-sm font-semibold">{metricValue}</p>
        </div>
      </div>
    </motion.button>
  );
}