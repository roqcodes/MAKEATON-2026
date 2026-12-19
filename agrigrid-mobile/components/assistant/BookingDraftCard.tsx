import { View, Pressable } from "react-native";
import { ArrowRight, Calendar, CheckCircle2, Clock, MapPin, Sparkles, Tractor } from "lucide-react-native";
import { AppText } from "@/components/ui";
import type { VoiceBookingDraft } from "@/lib/assistant/demo-agent";
import { assistantColors } from "@/constants/assistant-theme";
import type { AppLanguage } from "@/constants/i18n";

type Props = {
  draft: VoiceBookingDraft;
  language: AppLanguage;
  onConfirm: () => void;
  onModify?: () => void;
};

export function BookingDraftCard({ draft, language, onConfirm, onModify }: Props) {
  return (
    <View
      className="mt-3 w-full overflow-hidden rounded-2xl border bg-white p-4"
      style={{
        borderColor: "#D1E7DD",
        shadowColor: "#164E3C",
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 3,
      }}
    >
      <View className="flex-row items-center justify-between border-b border-slate-100 pb-3">
        <View className="flex-row items-center gap-2">
          <View
            className="h-8 w-8 items-center justify-center rounded-full"
            style={{ backgroundColor: assistantColors.primaryContainer }}
          >
            <CheckCircle2 size={18} color={assistantColors.primary} strokeWidth={2.5} />
          </View>
          <View>
            <AppText variant="label" style={{ color: assistantColors.primary, fontWeight: "800" }}>
              {language === "hi" ? "बुकिंग तैयार है" : language === "ml" ? "ബുക്കിംഗ് തയ്യാർ" : "Booking Ready"}
            </AppText>
            <AppText variant="caption" style={{ color: assistantColors.onSurfaceVariant, fontSize: 11 }}>
              {language === "hi" ? "इंदौर यार्ड से स्लॉट आरक्षित" : "Slot held at Indore Hub"}
            </AppText>
          </View>
        </View>

        <View
          className="rounded-full px-2.5 py-1"
          style={{ backgroundColor: "#E8F5EF" }}
        >
          <AppText variant="caption" style={{ color: assistantColors.primary, fontWeight: "700", fontSize: 11 }}>
            {draft.pricingUnit === "day" ? "Day Rental" : "Per Acre"}
          </AppText>
        </View>
      </View>

      <View className="mt-3.5 gap-2.5">
        <View className="flex-row items-center gap-2.5">
          <Tractor size={18} color={assistantColors.primary} />
          <AppText variant="label" style={{ color: assistantColors.onSurface, fontWeight: "700", fontSize: 16 }}>
            {draft.equipmentName}
          </AppText>
        </View>

        <View className="flex-row items-center gap-2.5">
          <MapPin size={18} color={assistantColors.onSurfaceVariant} />
          <AppText variant="body" style={{ color: assistantColors.onSurfaceVariant, fontSize: 14 }}>
            {draft.fieldLabel}
          </AppText>
        </View>

        <View className="flex-row items-center gap-4">
          <View className="flex-row items-center gap-1.5">
            <Calendar size={16} color={assistantColors.onSurfaceVariant} />
            <AppText variant="body" style={{ color: assistantColors.onSurfaceVariant, fontSize: 13 }}>
              {draft.dateLabel}
            </AppText>
          </View>
          <View className="flex-row items-center gap-1.5">
            <Clock size={16} color={assistantColors.onSurfaceVariant} />
            <AppText variant="body" style={{ color: assistantColors.onSurfaceVariant, fontSize: 13 }}>
              {draft.timeLabel}
            </AppText>
          </View>
        </View>
      </View>

      <View className="mt-4 flex-row items-center justify-between rounded-xl bg-slate-50 p-3">
        <View>
          <AppText variant="caption" style={{ color: assistantColors.onSurfaceVariant, fontSize: 11 }}>
            {language === "hi" ? "कुल अनुमानित खर्च" : "Estimated Total"}
          </AppText>
          <AppText
            variant="subtitle"
            style={{ color: assistantColors.primary, fontWeight: "800", fontSize: 18 }}
          >
            ₹{draft.estimatedTotalInr.toLocaleString("en-IN")}
          </AppText>
        </View>

        <AppText variant="caption" style={{ color: assistantColors.onSurfaceVariant, fontSize: 11 }}>
          ₹{draft.agreedRateInr}/{draft.pricingUnit === "day" ? "day" : "ac"}
        </AppText>
      </View>

      <View className="mt-3.5 gap-2">
        <Pressable
          onPress={onConfirm}
          className="flex-row items-center justify-center gap-2 rounded-xl py-3.5 active:opacity-90"
          style={{ backgroundColor: assistantColors.primary }}
          accessibilityRole="button"
          accessibilityLabel="Confirm booking"
        >
          <AppText variant="label" style={{ color: "#FFFFFF", fontWeight: "700" }}>
            {language === "hi" ? "बुकिंग की पुष्टि करें" : "Review & Confirm Booking"}
          </AppText>
          <ArrowRight size={16} color="#FFFFFF" strokeWidth={2.5} />
        </Pressable>

        {onModify ? (
          <Pressable
            onPress={onModify}
            className="items-center py-1.5"
            accessibilityRole="button"
            accessibilityLabel="Modify booking"
          >
            <AppText variant="caption" style={{ color: assistantColors.onSurfaceVariant, fontWeight: "600" }}>
              {language === "hi" ? "खेत या समय बदलें" : "Change plot or date"}
            </AppText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
