import { Pressable, View } from "react-native";
import { ChevronDown } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { cn } from "@/lib/utils";
import { colors } from "@/constants/theme";

type SelectFieldProps = {
  label: string;
  value?: string;
  placeholder: string;
  error?: string;
  disabled?: boolean;
  onPress: () => void;
  className?: string;
};

export function SelectField({
  label,
  value,
  placeholder,
  error,
  disabled,
  onPress,
  className,
}: SelectFieldProps) {
  const hasValue = Boolean(value?.trim());

  return (
    <View className={cn("w-full", className)}>
      <AppText variant="label" className="mb-2">
        {label}
      </AppText>
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        onPress={onPress}
        className={cn(
          "min-h-14 flex-row items-center justify-between rounded-2xl border-2 border-border bg-surface px-4",
          error && "border-danger",
          disabled && "opacity-50",
        )}
      >
        <AppText
          variant="body"
          className={cn("flex-1 pr-2", !hasValue && "text-muted")}
          numberOfLines={1}
        >
          {hasValue ? value : placeholder}
        </AppText>
        <ChevronDown size={20} color={colors.muted} />
      </Pressable>
      {error ? (
        <AppText variant="caption" className="mt-1.5 text-danger">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}