import { AppScrollView } from "@/components/ui/AppScrollView";
import { ChoiceChip } from "@/components/ui";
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
          <ChoiceChip
            key={cat.key}
            label={label}
            selected={selected}
            tone="solid"
            className="mr-2.5"
            accessibilityRole="tab"
            onPress={() => onChange(cat.key)}
          />
        );
      })}
    </AppScrollView>
  );
}
