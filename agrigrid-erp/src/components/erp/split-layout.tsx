"use client";

import * as React from "react";
import { PanelLeft, PanelRight, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";

type SplitLayoutProps = {
  left?: React.ReactNode;
  center: React.ReactNode;
  right?: React.ReactNode;
  leftLabel?: string;
  rightLabel?: string;
  className?: string;
  /** Hide left pane by default on tablet */
  defaultLeftOpen?: boolean;
  defaultRightOpen?: boolean;
};

export function SplitLayout({
  left,
  center,
  right,
  leftLabel = "Filters",
  rightLabel = "Details",
  className,
  defaultLeftOpen = true,
  defaultRightOpen = true,
}: SplitLayoutProps) {
  const isMobile = useIsMobile();
  const [leftOpen, setLeftOpen] = React.useState(defaultLeftOpen);
  const [rightOpen, setRightOpen] = React.useState(defaultRightOpen);
  const [mobilePane, setMobilePane] = React.useState<"left" | "right" | null>(null);

  React.useEffect(() => {
    if (isMobile) {
      setLeftOpen(false);
      setRightOpen(false);
    } else {
      setLeftOpen(defaultLeftOpen);
      setRightOpen(defaultRightOpen);
      setMobilePane(null);
    }
  }, [isMobile, defaultLeftOpen, defaultRightOpen]);

  const showLeft = !isMobile && left && leftOpen;
  const showRight = !isMobile && right && rightOpen;

  return (
    <div className={cn("flex min-h-0 flex-1 flex-col", className)}>
      {(left || right) && (
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/60 px-3 py-2 md:hidden">
          {left ? (
            <Button
              type="button"
              variant={mobilePane === "left" ? "secondary" : "outline"}
              size="sm"
              onClick={() => setMobilePane((p) => (p === "left" ? null : "left"))}
            >
              <PanelLeft className="size-3.5" />
              {leftLabel}
            </Button>
          ) : (
            <span />
          )}
          {right ? (
            <Button
              type="button"
              variant={mobilePane === "right" ? "secondary" : "outline"}
              size="sm"
              onClick={() => setMobilePane((p) => (p === "right" ? null : "right"))}
            >
              {rightLabel}
              <PanelRight className="size-3.5" />
            </Button>
          ) : null}
        </div>
      )}

      <div className="flex min-h-[min(48vh,560px)] min-w-0 flex-1 md:min-h-0 md:h-full">
        {showLeft ? (
          <aside className="hidden w-[280px] min-h-0 shrink-0 flex-col overflow-hidden border-r border-border/60 bg-canvas md:flex lg:w-[300px]">
            {left}
          </aside>
        ) : left ? (
          <div className="hidden shrink-0 flex-col border-r border-border/60 md:flex">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="m-2"
              aria-label={`Show ${leftLabel}`}
              onClick={() => setLeftOpen(true)}
            >
              <PanelLeft className="size-4" />
            </Button>
          </div>
        ) : null}

        <main className="relative flex min-h-[280px] min-w-0 flex-1 flex-col md:min-h-0">{center}</main>

        {showRight ? (
          <aside className="hidden w-[320px] min-h-0 shrink-0 flex-col overflow-hidden border-l border-border/60 bg-canvas md:flex lg:w-[360px] xl:w-[400px]">
            <motion.div
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="flex min-h-0 flex-1 flex-col"
            >
              {right}
            </motion.div>
          </aside>
        ) : right ? (
          <div className="hidden shrink-0 flex-col border-l border-border/60 md:flex">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="m-2"
              aria-label={`Show ${rightLabel}`}
              onClick={() => setRightOpen(true)}
            >
              <PanelRight className="size-4" />
            </Button>
          </div>
        ) : null}
      </div>

      <AnimatePresence>
        {isMobile && mobilePane && (mobilePane === "left" ? left : right) ? (
          <motion.div
            key={mobilePane}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-0 bottom-0 z-50 flex max-h-[78vh] flex-col rounded-t-2xl border border-border/60 bg-canvas shadow-soft md:hidden"
            role="dialog"
            aria-label={mobilePane === "left" ? leftLabel : rightLabel}
          >
            <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
              <span className="text-sm font-semibold font-display">
                {mobilePane === "left" ? leftLabel : rightLabel}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Close panel"
                onClick={() => setMobilePane(null)}
              >
                <X className="size-4" />
              </Button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              {mobilePane === "left" ? left : right}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {isMobile && mobilePane ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-foreground/20 md:hidden"
          aria-label="Close panel overlay"
          onClick={() => setMobilePane(null)}
        />
      ) : null}
    </div>
  );
}