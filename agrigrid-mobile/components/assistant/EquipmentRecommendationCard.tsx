import { View, Pressable, ScrollView } from "react-native";
import { Image } from "expo-image";
import { Check, Sparkles, Tag } from "lucide-react-native";
import { AppText } from "@/components/ui";
import type { CatalogItem } from "@/lib/types/catalog";
import { assistantColors } from "@/constants/assistant-theme";
import type { AppLanguage } from "@/constants/i18n";

type Props = {
  items: CatalogItem[];
  language: AppLanguage;
  onSelect: (item: CatalogItem) => void;
};

export function EquipmentRecommendationCard({ items, language, onSelect }: Props) {
  if (!items.length) return null;

  return (
    <View className="mt-3 w-full">
      <View className="mb-2 flex-row items-center gap-1.5 px-1">
        <Sparkles size={14} color={assistantColors.primary} />
        <AppText variant="caption" style={{ color: assistantColors.onSurfaceVariant, fontWeight: "600" }}>
          {language === "hi"
            ? "यार्ड में उपलब्ध विकल्प"
            : language === "ml"
              ? "ലഭ്യമായ മെഷീനുകൾ"
              : "Available at Indore Yard"}
        </AppText>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 12, paddingVertical: 4, paddingHorizontal: 2 }}
      >
        {items.map((item) => {
          const unitLabel =
            item.unit === "day"
              ? language === "hi"
                ? "/ दिन"
                : "/ day"
              : language === "hi"
                ? "/ एकड़"
                : "/ acre";

          return (
            <Pressable
              key={item.id}
              onPress={() => onSelect(item)}
              className="w-64 overflow-hidden rounded-2xl border bg-white active:scale-[0.98]"
              style={{
                borderColor: assistantColors.border,
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.05,
                shadowRadius: 6,
                elevation: 2,
              }}
            >
              <View className="relative h-28 w-full bg-slate-100">
                <Image
                  source={{ uri: item.imageUrl }}
                  style={{ width: "100%", height: "100%" }}
                  contentFit="cover"
                  transition={200}
                />
                <View
                  className="absolute right-2 top-2 rounded-full px-2 py-0.5"
                  style={{ backgroundColor: "rgba(22, 78, 60, 0.9)" }}
                >
                  <AppText variant="caption" style={{ color: "#FFFFFF", fontSize: 11, fontWeight: "600" }}>
                    {item.available ? (language === "hi" ? "तैयार" : "Available") : "On Request"}
                  </AppText>
                </View>
              </View>

              <View className="p-3.5">
                <AppText
                  variant="label"
                  numberOfLines={1}
                  style={{ color: assistantColors.onSurface, fontWeight: "700" }}
                >
                  {item.name}
                </AppText>
                <AppText
                  variant="caption"
                  numberOfLines={1}
                  className="mt-0.5"
                  style={{ color: assistantColors.onSurfaceVariant }}
                >
                  {item.summary}
                </AppText>

                <View className="mt-3 flex-row items-center justify-between pt-2 border-t border-slate-100">
                  <View className="flex-row items-baseline gap-0.5">
                    <AppText
                      variant="label"
                      style={{ color: assistantColors.primary, fontWeight: "800", fontSize: 16 }}
                    >
                      ₹{item.priceInr.toLocaleString("en-IN")}
                    </AppText>
                    <AppText variant="caption" style={{ color: assistantColors.onSurfaceVariant, fontSize: 12 }}>
                      {unitLabel}
                    </AppText>
                  </View>

                  <View
                    className="flex-row items-center gap-1 rounded-full px-3 py-1.5"
                    style={{ backgroundColor: assistantColors.primary }}
                  >
                    <Check size={12} color="#FFFFFF" strokeWidth={3} />
                    <AppText variant="caption" style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 11 }}>
                      {language === "hi" ? "चुनें" : "Select"}
                    </AppText>
                  </View>
                </View>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
