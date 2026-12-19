import { Pressable, type PressableProps, ActivityIndicator } from "react-native";
import { cn } from "@/lib/utils";
import { AppText } from "./AppText";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const variantClass: Record<Variant, string> = {
  primary: "bg-primary active:opacity-90",
  secondary: "bg-surface border-2 border-border active:bg-background",
  outline: "bg-surface border-2 border-border active:bg-background",
  ghost: "bg-transparent active:bg-background",
  danger: "bg-danger active:opacity-90",
};

/** Shared touch targets: sm 44px, md 48px, lg 56px (matches inputs). */
export const buttonSizeClass: Record<Size, string> = {
  sm: "min-h-11 px-4 rounded-xl",
  md: "min-h-12 px-5 rounded-2xl",
  lg: "min-h-14 w-full px-6 rounded-2xl",
};

const textClassForSize: Record<Size, string> = {
  sm: "text-sm",
  md: "text-sm",
  lg: "text-base",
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
        buttonSizeClass[size],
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
            textClassForSize[size],
            textClassName,
          )}
        >
          {title}
        </AppText>
      )}
    </Pressable>
  );
}