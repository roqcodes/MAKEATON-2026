import { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  FadeIn,
  FadeOut,
} from "react-native-reanimated";
import { Sparkles } from "lucide-react-native";
import { AppText } from "@/components/ui";
import { assistantColors } from "@/constants/assistant-theme";
import type { AppLanguage } from "@/constants/i18n";

type Props = {
  language: AppLanguage;
};

const phrasesByLang: Record<AppLanguage, string[]> = {
  hi: [
    "आपकी बात समझ रहे हैं…",
    "इंदौर यार्ड में मशीनें देख रहे हैं…",
    "खेत और सही रेट मिला रहे हैं…",
  ],
  ml: [
    "നിങ്ങളുടെ ചോദ്യം പരിശോധിക്കുന്നു…",
    "യാർഡിലെ യന്ത്രങ്ങൾ നോക്കുന്നു…",
    "നിരക്കുകൾ പരിശോധിക്കുന്നു…",
  ],
  en: [
    "Understanding your request…",
    "Checking Indore Hub machinery…",
    "Calculating rates and schedule…",
  ],
};

export function DynamicProcessingView({ language }: Props) {
  const [phraseIndex, setPhraseIndex] = useState(0);
  const phrases = phrasesByLang[language] ?? phrasesByLang.en;

  const bar1 = useSharedValue(8);
  const bar2 = useSharedValue(16);
  const bar3 = useSharedValue(12);
  const bar4 = useSharedValue(22);

  useEffect(() => {
    bar1.value = withRepeat(
      withSequence(withTiming(24, { duration: 320 }), withTiming(6, { duration: 320 })),
      -1,
      true,
    );
    bar2.value = withRepeat(
      withSequence(withTiming(8, { duration: 280 }), withTiming(28, { duration: 280 })),
      -1,
      true,
    );
    bar3.value = withRepeat(
      withSequence(withTiming(26, { duration: 350 }), withTiming(10, { duration: 350 })),
      -1,
      true,
    );
    bar4.value = withRepeat(
      withSequence(withTiming(10, { duration: 300 }), withTiming(22, { duration: 300 })),
      -1,
      true,
    );

    const interval = setInterval(() => {
      setPhraseIndex((prev) => (prev + 1) % phrases.length);
    }, 1400);

    return () => clearInterval(interval);
  }, [bar1, bar2, bar3, bar4, phrases.length]);

  const style1 = useAnimatedStyle(() => ({ height: bar1.value }));
  const style2 = useAnimatedStyle(() => ({ height: bar2.value }));
  const style3 = useAnimatedStyle(() => ({ height: bar3.value }));
  const style4 = useAnimatedStyle(() => ({ height: bar4.value }));

  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(150)}
      className="my-3 w-full rounded-2xl border bg-white p-4"
      style={{
        borderColor: assistantColors.border,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
        elevation: 2,
      }}
    >
      <View className="flex-row items-center gap-3">
        <View
          className="h-10 w-10 items-center justify-center rounded-xl"
          style={{ backgroundColor: assistantColors.primaryContainer }}
        >
          <Sparkles size={18} color={assistantColors.primary} />
        </View>

        <View className="flex-1">
          <AppText
            variant="caption"
            style={{ color: assistantColors.primary, fontWeight: "700", textTransform: "uppercase", fontSize: 10 }}
          >
            {language === "hi" ? "एग्रीग्रिड एआई" : "AgriGrid AI"}
          </AppText>
          <AppText
            variant="label"
            numberOfLines={1}
            style={{ color: assistantColors.onSurface, fontWeight: "600", fontSize: 14 }}
          >
            {phrases[phraseIndex]}
          </AppText>
        </View>

        <View className="flex-row items-center gap-1 h-8 px-2">
          <Animated.View style={[{ width: 3.5, backgroundColor: assistantColors.primary, borderRadius: 2 }, style1]} />
          <Animated.View style={[{ width: 3.5, backgroundColor: assistantColors.primary, borderRadius: 2 }, style2]} />
          <Animated.View style={[{ width: 3.5, backgroundColor: assistantColors.primary, borderRadius: 2 }, style3]} />
          <Animated.View style={[{ width: 3.5, backgroundColor: assistantColors.primary, borderRadius: 2 }, style4]} />
        </View>
      </View>
    </Animated.View>
  );
}
