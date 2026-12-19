import { TextInput, View } from "react-native";
import { AppText } from "./AppText";
import { cn } from "@/lib/utils";

type InputProps = {
  label?: string;
  error?: string;
  className?: string;
  inputClassName?: string;
} & React.ComponentProps<typeof TextInput>;

export function Input({
  label,
  error,
  className,
  inputClassName,
  ...props
}: InputProps) {
  return (
    <View className={cn("w-full", className)}>
      {label ? (
        <AppText variant="label" className="mb-2">
          {label}
        </AppText>
      ) : null}
      <TextInput
        placeholderTextColor="#5C6B63"
        className={cn(
          "min-h-14 rounded-2xl border-2 border-border bg-surface px-4 font-sans text-base text-foreground",
          error && "border-danger",
          inputClassName,
        )}
        {...props}
      />
      {error ? (
        <AppText variant="caption" className="mt-1.5 text-danger">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}
