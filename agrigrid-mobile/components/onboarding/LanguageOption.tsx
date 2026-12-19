import { Pressable, View } from "react-native";
import { Check } from "lucide-react-native";
import { AppText } from "@/components/ui";
import { cn } from "@/lib/utils";
import { colors } from "@/constants/theme";
import type { AppLanguage } from "@/constants/i18n";

type LanguageOptionProps = {
  lang: AppLanguage;
  label: string;
  nativeLabel: string;
  selected: boolean;
  onSelect: () => void;
};

export function LanguageOption({
  label,
  nativeLabel,
  selected,
  onSelect,
}: LanguageOptionProps) {
  return (
    <Pressable
      onPress={onSelect}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      className={cn(
        "min-h-[112px] flex-1 justify-between rounded-2xl border-2 p-4",
        selected ? "border-primary bg-primary/10" : "border-border bg-surface",
      )}
    >
      <View className="flex-row items-start justify-between">
        <AppText variant="subtitle" className={selected ? "text-primary" : undefined}>
          {nativeLabel}
        </AppText>
        <View
          className={cn(
            "h-6 w-6 items-center justify-center rounded-full",
            selected ? "bg-primary" : "border border-border bg-surface",
          )}
        >
          {selected ? <Check size={14} color={colors.primaryForeground} strokeWidth={3} /> : null}
        </View>
      </View>
      <AppText variant="caption" className="mt-3">
        {label}
      </AppText>
    </Pressable>
  );
}
