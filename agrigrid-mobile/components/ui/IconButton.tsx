import { Pressable, type PressableProps } from "react-native";
import type { LucideIcon } from "lucide-react-native";
import { cn } from "@/lib/utils";
import { colors } from "@/constants/theme";

type IconButtonProps = PressableProps & {
  icon: LucideIcon;
  size?: number;
  variant?: "default" | "primary" | "ghost";
  className?: string;
  accessibilityLabel: string;
};

export function IconButton({
  icon: Icon,
  size = 22,
  variant = "default",
  className,
  accessibilityLabel,
  ...props
}: IconButtonProps) {
  const tone =
    variant === "primary"
      ? colors.primaryForeground
      : variant === "ghost"
        ? colors.muted
        : colors.foreground;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      className={cn(
        "h-11 w-11 items-center justify-center rounded-full",
        variant === "primary" && "bg-primary",
        variant === "default" && "bg-surface border border-border",
        variant === "ghost" && "bg-transparent",
        className,
      )}
      {...props}
    >
      <Icon size={size} color={variant === "primary" ? tone : tone} strokeWidth={2} />
    </Pressable>
  );
}