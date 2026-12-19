import type { ReactNode } from "react";
import { View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";

const STAGGER_MS = 28;
const DURATION_MS = 180;

type EnterProps = {
  children: ReactNode;
  index?: number;
  className?: string;
};

export function Enter({ children, index = 0, className }: EnterProps) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return <ViewCompat className={className}>{children}</ViewCompat>;
  }

  const entering = FadeIn.duration(DURATION_MS).delay(index * STAGGER_MS);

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