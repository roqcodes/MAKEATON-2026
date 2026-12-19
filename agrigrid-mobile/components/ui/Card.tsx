import { Pressable, View, type PressableProps } from "react-native";
import { cn } from "@/lib/utils";

type CardProps = {
  children: React.ReactNode;
  className?: string;
  onPress?: PressableProps["onPress"];
};

export function Card({ children, className, onPress }: CardProps) {
  const shell = cn(
    "rounded-2xl border border-border bg-surface p-5",
    className,
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        className={cn(shell, "active:opacity-95")}
        accessibilityRole="button"
      >
        {children}
      </Pressable>
    );
  }

  return <View className={shell}>{children}</View>;
}
