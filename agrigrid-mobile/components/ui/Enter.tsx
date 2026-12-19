import type { ReactNode } from "react";
import { View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";

/** Whole-screen fade on mount (opacity only — no motion). */
export const SCREEN_FADE_MS = 260;

const STAGGER_MS = 28;

type EnterProps = {
  children: ReactNode;
  index?: number;
  className?: string;
  /** Override fade length; defaults to screen fade timing. */
  durationMs?: number;
};

export function Enter({ children, index = 0, className, durationMs = SCREEN_FADE_MS }: EnterProps) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return <ViewCompat className={className}>{children}</ViewCompat>;
  }

  const entering = FadeIn.duration(durationMs).delay(index * STAGGER_MS);

  return (
    <Animated.View entering={entering} className={cn("w-full", className)}>
      {children}
    </Animated.View>
  );
}

function ViewCompat({ children, className }: { children: ReactNode; className?: string }) {
  if (!className) return <>{children}</>;
  return <View className={className}>{children}</View>;
}