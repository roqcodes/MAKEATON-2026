"use client";

import * as React from "react";
import { PanelLeft, PanelRight, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const SPLIT_BREAKPOINT = 1024;

function useIsCompactSplit() {
  const [isCompact, setIsCompact] = React.useState(false);

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${SPLIT_BREAKPOINT - 1}px)`);
    const onChange = () => setIsCompact(window.innerWidth < SPLIT_BREAKPOINT);
    mql.addEventListener("change", onChange);
    setIsCompact(window.innerWidth < SPLIT_BREAKPOINT);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  return isCompact;
}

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
  const isCompact = useIsCompactSplit();
  const [leftOpen, setLeftOpen] = React.useState(defaultLeftOpen);
  const [rightOpen, setRightOpen] = React.useState(defaultRightOpen);
  const [drawerPane, setDrawerPane] = React.useState<"left" | "right" | null>(null);

  React.useEffect(() => {
    if (isCompact) {
      setLeftOpen(false);
      setRightOpen(false);
    } else {
      setLeftOpen(defaultLeftOpen);
      setRightOpen(defaultRightOpen);
      setDrawerPane(null);
    }
  }, [isCompact, defaultLeftOpen, defaultRightOpen]);

  const showLeft = !isCompact && left && leftOpen;
  const showRight = !isCompact && right && rightOpen;

  return (
    <div className={cn("flex min-h-0 flex-1 flex-col", className)}>
      {(left || right) && (
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/60 px-3 py-2 lg:hidden">
          {left ? (
            <Button
              type="button"
              variant={drawerPane === "left" ? "secondary" : "outline"}
              size="sm"
              onClick={() => setDrawerPane((p) => (p === "left" ? null : "left"))}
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
              variant={drawerPane === "right" ? "secondary" : "outline"}
              size="sm"
              onClick={() => setDrawerPane((p) => (p === "right" ? null : "right"))}
            >
              {rightLabel}
              <PanelRight className="size-3.5" />
            </Button>
          ) : null}
        </div>
      )}

      <div className="flex min-h-[min(48vh,560px)] min-w-0 flex-1 lg:h-full lg:min-h-0">
        {showLeft ? (
          <aside className="hidden min-h-0 w-[235px] shrink-0 flex-col overflow-hidden border-r border-border/60 bg-canvas lg:flex xl:w-[280px]">
            {left}
          </aside>
        ) : left ? (
          <div className="hidden shrink-0 flex-col border-r border-border/60 lg:flex">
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

        <main className="relative flex min-h-[280px] min-w-0 flex-1 flex-col lg:min-h-0">{center}</main>

        {showRight ? (
          <aside className="hidden min-h-0 w-[265px] shrink-0 flex-col overflow-hidden border-l border-border/60 bg-canvas lg:flex xl:w-[340px] 2xl:w-[400px]">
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
          <div className="hidden shrink-0 flex-col border-l border-border/60 lg:flex">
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
        {isCompact && drawerPane && (drawerPane === "left" ? left : right) ? (
          <motion.div
            key={drawerPane}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-0 bottom-0 z-50 flex max-h-[82dvh] flex-col rounded-t-2xl border border-border/60 bg-canvas pb-[env(safe-area-inset-bottom)] shadow-drop lg:hidden"
            role="dialog"
            aria-label={drawerPane === "left" ? leftLabel : rightLabel}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-border/60 px-4 py-3">
              <span className="font-display text-sm font-semibold">
                {drawerPane === "left" ? leftLabel : rightLabel}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Close panel"
                onClick={() => setDrawerPane(null)}
              >
                <X className="size-4" />
              </Button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain">
              {drawerPane === "left" ? left : right}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {isCompact && drawerPane ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-foreground/20 lg:hidden"
          aria-label="Close panel overlay"
          onClick={() => setDrawerPane(null)}
        />
      ) : null}
    </div>
  );
}