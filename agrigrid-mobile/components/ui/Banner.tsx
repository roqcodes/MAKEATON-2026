import { View } from "react-native";
import { CheckCircle2 } from "lucide-react-native";
import { AppText } from "./AppText";
import { cn } from "@/lib/utils";
import { colors } from "@/constants/theme";

type BannerProps = {
  title: string;
  message?: string;
  tone?: "success" | "danger" | "info";
  className?: string;
};

const toneBg = {
  success: "bg-success/15",
  danger: "bg-danger/15",
  info: "bg-info/15",
};

export function Banner({ title, message, tone = "success", className }: BannerProps) {
  return (
    <View className={cn("flex-row items-start gap-3 rounded-lg p-4", toneBg[tone], className)}>
      <CheckCircle2 size={22} color={colors.success} />
      <View className="flex-1">
        <AppText variant="label">{title}</AppText>
        {message ? (
          <AppText variant="caption" className="mt-1">
            {message}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}