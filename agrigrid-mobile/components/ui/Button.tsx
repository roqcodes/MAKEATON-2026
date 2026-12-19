import { Pressable, type PressableProps, ActivityIndicator, View } from "react-native";
import { cn } from "@/lib/utils";
import { AppText } from "./AppText";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const variantClass: Record<Variant, string> = {
  primary: "bg-primary active:opacity-90",
  secondary: "bg-surface border border-border active:bg-background",
  ghost: "bg-transparent active:bg-background",
  danger: "bg-danger active:opacity-90",
};

const sizeClass: Record<Size, string> = {
  sm: "min-h-10 px-3 rounded-xl",
  md: "min-h-12 px-4 rounded-xl",
  lg: "min-h-14 px-5 rounded-xl",
};

type ButtonProps = PressableProps & {
  title: string;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  className?: string;
  textClassName?: string;
};

export function Button({
  title,
  variant = "primary",
  size = "md",
  loading,
  disabled,
  className,
  textClassName,
  ...props
}: ButtonProps) {
  const isPrimary = variant === "primary" || variant === "danger";

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      className={cn(
        "flex-row items-center justify-center",
        variantClass[variant],
        sizeClass[size],
        (disabled || loading) && "opacity-50",
        className,
      )}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={isPrimary ? "#FFFFFF" : "#164E3C"} />
      ) : (
        <AppText
          variant="label"
          className={cn(
            isPrimary ? "text-primary-foreground" : "text-foreground",
            textClassName,
          )}
        >
          {title}
        </AppText>
      )}
    </Pressable>
  );
}