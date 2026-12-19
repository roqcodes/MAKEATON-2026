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
  size?: "default" | "compact";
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
  size = "default",
}: AssetCardProps) {
  const compact = size === "compact";
  const [imgError, setImgError] = React.useState(false);

  React.useEffect(() => {
    setImgError(false);
  }, [imageSrc]);

  const isExternalCustom =
    /^https?:\/\//i.test(imageSrc) && !imageSrc.startsWith("https://images.unsplash.com/");

  return (
    <motion.button
      type="button"
      layout
      onClick={onSelect}
      className={cn(
        "group relative flex w-full flex-col overflow-hidden border border-border/60 bg-canvas text-left shadow-soft transition-shadow hover:shadow-float focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        compact ? "rounded-xl" : "rounded-2xl",
        selected && "ring-2 ring-primary ring-offset-2 ring-offset-canvas",
        className,
      )}
    >
      <div
        className={cn(
          "relative w-full overflow-hidden bg-surface",
          compact ? "aspect-[5/3]" : "aspect-[4/3]",
        )}
      >
        {!imgError ? (
          <Image
            src={imageSrc}
            alt=""
            fill
            unoptimized={isExternalCustom}
            sizes={compact ? "(max-width: 768px) 45vw, 180px" : "(max-width: 768px) 50vw, 280px"}
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-accent to-muted" />
        )}
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/35 to-transparent" />
        <div className={cn("absolute", compact ? "left-2 top-2" : "left-3 top-3")}>
          <AssetStatusBadge status={status} />
        </div>
      </div>
      <div
        className={cn(
          "flex items-end justify-between gap-2",
          compact ? "px-2.5 py-2" : "px-3.5 py-3",
        )}
      >
        <div className="min-w-0">
          <p className={cn("truncate font-semibold tracking-tight", compact && "text-sm")}>
            {name}
          </p>
          <p className="truncate text-[11px] text-muted-foreground">{subtitle}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{metricLabel}</p>
          <p className={cn("tabular-nums font-semibold", compact ? "text-xs" : "text-sm")}>
            {metricValue}
          </p>
        </div>
      </div>
    </motion.button>
  );
}