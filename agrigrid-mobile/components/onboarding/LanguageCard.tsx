import { Pressable, View } from "react-native";
import { Check } from "lucide-react-native";
import { AppText } from "@/components/ui";
import { cn } from "@/lib/utils";
import { colors } from "@/constants/theme";

type LanguageCardProps = {
  nativeName: string;
  englishName: string;
  selected: boolean;
  disabled?: boolean;
  soonLabel?: string;
  onSelect: () => void;
};

export function LanguageCard({
  nativeName,
  englishName,
  selected,
  disabled,
  soonLabel,
  onSelect,
}: LanguageCardProps) {
  return (
    <Pressable
      onPress={onSelect}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled }}
      className={cn(
        "min-h-[76px] flex-row items-center gap-4 rounded-2xl border-2 px-5 py-4",
        selected ? "border-primary bg-primary/10" : "border-border bg-surface",
        disabled && "opacity-50",
      )}
    >
      <View className="flex-1">
        <AppText variant="subtitle" className={selected ? "text-primary" : undefined}>
          {nativeName}
        </AppText>
        <AppText variant="caption" className="mt-1">
          {disabled && soonLabel ? `${englishName} · ${soonLabel}` : englishName}
        </AppText>
      </View>
      <View
        className={cn(
          "h-7 w-7 items-center justify-center rounded-full",
          selected ? "bg-primary" : "border border-border bg-background",
        )}
      >
        {selected ? <Check size={16} color={colors.primaryForeground} strokeWidth={3} /> : null}
      </View>
    </Pressable>
  );
}