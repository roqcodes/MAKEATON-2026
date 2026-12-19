import { useEffect } from "react";
import { View, AccessibilityInfo } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  cancelAnimation,
} from "react-native-reanimated";
import { AudioLines, Mic, Hourglass, Volume2 } from "lucide-react-native";
import type { AssistantPhase } from "@/lib/assistant/demo-agent";
import { assistantColors } from "@/constants/assistant-theme";

type VoiceOrbProps = {
  phase: AssistantPhase;
};

const glyphSize = 40;

export function VoiceOrb({ phase }: VoiceOrbProps) {
  const scale = useSharedValue(1);
  const ringOpacity = useSharedValue(0.45);

  useEffect(() => {
    let reduceMotion = false;
    void AccessibilityInfo.isReduceMotionEnabled().then((v) => {
      reduceMotion = v;
      if (reduceMotion) return;
      if (phase === "listening" || phase === "processing" || phase === "speaking") {
        scale.value = withRepeat(
          withSequence(
            withTiming(1.06, { duration: 900 }),
            withTiming(1, { duration: 900 }),
          ),
          -1,
          true,
        );
        ringOpacity.value = withRepeat(
          withSequence(withTiming(0, { duration: 2200 }), withTiming(0.5, { duration: 0 })),
          -1,
        );
      } else {
        cancelAnimation(scale);
        cancelAnimation(ringOpacity);
        scale.value = withTiming(1);
        ringOpacity.value = 0.35;
      }
    });
    return () => {
      cancelAnimation(scale);
      cancelAnimation(ringOpacity);
    };
  }, [phase, ringOpacity, scale]);

  const coreStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const ringStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.value,
    transform: [{ scale: scale.value * 1.2 }],
  }));

  const coreColor =
    phase === "processing"
      ? assistantColors.surfaceContainer
      : phase === "offline" || phase === "error"
        ? assistantColors.error
        : assistantColors.primary;

  const Icon =
    phase === "processing"
      ? Hourglass
      : phase === "speaking"
        ? Volume2
        : phase === "listening"
          ? AudioLines
          : Mic;

  return (
    <View className="h-52 w-52 items-center justify-center">
      <Animated.View
        style={[
          ringStyle,
          {
            position: "absolute",
            width: 208,
            height: 208,
            borderRadius: 104,
            borderWidth: 2,
            borderColor: assistantColors.primary,
          },
        ]}
      />
      <Animated.View
        style={[
          coreStyle,
          {
            width: 144,
            height: 144,
            borderRadius: 72,
            backgroundColor: coreColor,
            alignItems: "center",
            justifyContent: "center",
          },
        ]}
      >
        <Icon size={glyphSize} color={assistantColors.onPrimary} />
      </Animated.View>
    </View>
  );
}