import { Pressable, type PressableProps } from "react-native";
import { cn } from "@/lib/utils";
import { AppText } from "./AppText";

type ChoiceChipProps = PressableProps & {
  label: string;
  selected?: boolean;
  /** pill for tags; rounded for wider options (e.g. time slots). */
  shape?: "pill" | "rounded";
  /** soft = tinted fill when selected; solid = primary fill (category tabs). */
  tone?: "soft" | "solid";
  className?: string;
};

export function ChoiceChip({
  label,
  selected = false,
  shape = "pill",
  tone = "soft",
  className,
  ...props
}: ChoiceChipProps) {
  const selectedSoft = selected && tone === "soft";
  const selectedSolid = selected && tone === "solid";

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      className={cn(
        "min-h-11 items-center justify-center border-2 px-4 active:opacity-90",
        shape === "pill" ? "rounded-full" : "min-h-12 rounded-2xl",
        selectedSolid && "border-primary bg-primary",
        selectedSoft && "border-primary bg-primary/10",
        !selected && "border-border bg-surface",
        className,
      )}
      {...props}
    >
      <AppText
        variant="label"
        className={cn(
          selectedSolid && "text-primary-foreground",
          selectedSoft && "text-primary",
        )}
      >
        {label}
      </AppText>
    </Pressable>
  );
}