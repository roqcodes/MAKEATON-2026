import { Pressable, type PressableProps } from "react-native";
import type { LucideIcon } from "lucide-react-native";
import { cn } from "@/lib/utils";
import { colors } from "@/constants/theme";

type IconButtonSize = "sm" | "md" | "lg";

const dimensionClass: Record<IconButtonSize, string> = {
  sm: "h-11 w-11 rounded-xl",
  md: "h-11 w-11 rounded-2xl",
  lg: "h-14 w-14 rounded-2xl",
};

const iconPixelSize: Record<IconButtonSize, number> = {
  sm: 18,
  md: 20,
  lg: 22,
};

type IconButtonProps = PressableProps & {
  icon: LucideIcon;
  size?: IconButtonSize;
  iconSize?: number;
  variant?: "default" | "primary" | "ghost" | "tinted";
  className?: string;
  accessibilityLabel: string;
};

export function IconButton({
  icon: Icon,
  size = "md",
  iconSize,
  variant = "default",
  className,
  accessibilityLabel,
  ...props
}: IconButtonProps) {
  const iconColor =
    variant === "primary"
      ? colors.primaryForeground
      : variant === "ghost"
        ? colors.muted
        : variant === "tinted"
          ? colors.primary
          : colors.foreground;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      className={cn(
        "items-center justify-center active:opacity-90",
        dimensionClass[size],
        variant === "primary" && "bg-primary",
        variant === "default" && "border-2 border-border bg-surface",
        variant === "ghost" && "bg-transparent",
        variant === "tinted" && "border-2 border-primary/20 bg-primary/10",
        className,
      )}
      {...props}
    >
      <Icon
        size={iconSize ?? iconPixelSize[size]}
        color={iconColor}
        strokeWidth={2}
      />
    </Pressable>
  );
}