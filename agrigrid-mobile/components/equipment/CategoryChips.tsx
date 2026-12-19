import { Pressable } from "react-native";
import { AppScrollView } from "@/components/ui/AppScrollView";
import { AppText } from "@/components/ui";
import { cn } from "@/lib/utils";
import {
  catalogCategories,
  type EquipmentCategory,
} from "@/data/seed/catalog";
import { useAppStore } from "@/stores/useAppStore";

type CategoryChipsProps = {
  value: EquipmentCategory;
  onChange: (category: EquipmentCategory) => void;
};

export function CategoryChips({ value, onChange }: CategoryChipsProps) {
  const lang = useAppStore((s) => s.language);

  return (
    <AppScrollView horizontal className="-mx-1">
      {catalogCategories.map((cat) => {
        const selected = value === cat.key;
        const label = lang === "hi" ? cat.labelHi : cat.labelEn;
        return (
          <Pressable
            key={cat.key}
            onPress={() => onChange(cat.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            className={cn(
              "mr-2 rounded-full px-4 py-2.5",
              selected ? "bg-primary" : "border border-border bg-surface",
            )}
          >
            <AppText
              variant="label"
              className={selected ? "text-primary-foreground" : "text-foreground"}
            >
              {label}
            </AppText>
          </Pressable>
        );
      })}
    </AppScrollView>
  );
}