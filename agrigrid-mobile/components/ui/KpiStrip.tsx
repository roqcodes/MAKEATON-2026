import { View } from "react-native";
import { AppText } from "./AppText";
import { cn } from "@/lib/utils";

export type KpiItem = {
  label: string;
  value: string;
};

type KpiStripProps = {
  items: KpiItem[];
  className?: string;
};

/** One row of compact stat chips (3–4 items). */
export function KpiStrip({ items, className }: KpiStripProps) {
  if (!items.length) return null;

  return (
    <View className={cn("flex-row gap-2", className)}>
      {items.map((item) => (
        <View
          key={item.label}
          className="min-h-[52px] min-w-0 flex-1 justify-center rounded-xl border border-border bg-surface px-2.5 py-2"
        >
          <AppText variant="caption" muted numberOfLines={1} className="text-[11px] leading-tight">
            {item.label}
          </AppText>
          <AppText variant="label" numberOfLines={1} className="mt-0.5 text-sm tabular-nums leading-tight">
            {item.value}
          </AppText>
        </View>
      ))}
    </View>
  );
}