import { useMemo, useState } from "react";
import { View, Switch, Pressable } from "react-native";
import { AppScrollView } from "@/components/ui/AppScrollView";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import {
  AppText,
  Button,
  Banner,
  Collapsible,
  IconButton,
  StatusBadge,
} from "@/components/ui";
import { ScreenRoot } from "@/components/layout/ScreenRoot";
import { getPackage, type PackageBookingPayload } from "@/data/seed/packages";
import { useCopy } from "@/hooks/useCopy";
import { useFarmStore } from "@/stores/useFarmStore";
import { useBookingsStore } from "@/stores/useBookingsStore";
import { colors } from "@/constants/theme";

export default function PackageDetailScreen() {
  const { id, seasonId } = useLocalSearchParams<{ id: string; seasonId?: string }>();
  const router = useRouter();
  const copy = useCopy();
  const insets = useSafeAreaInsets();
  const seasons = useFarmStore((s) => s.seasons);
  const fields = useFarmStore((s) => s.fields);
  const addBooking = useBookingsStore((s) => s.addBooking);

  const pkg = id ? getPackage(id) : undefined;
  const [villageGroup, setVillageGroup] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const linkedSeason = useMemo(() => {
    if (seasonId) return seasons.find((s) => s.id === seasonId);
    if (!pkg) return undefined;
    return seasons.find((s) => s.crop === pkg.crop);
  }, [seasonId, seasons, pkg]);

  const linkedField = linkedSeason
    ? fields.find((f) => f.id === linkedSeason.fieldId)
    : undefined;

  if (!pkg) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <AppText>Package not found</AppText>
      </View>
    );
  }

  const totalInr =
    pkg.bundleTotalInr - (villageGroup ? pkg.groupDiscountInr : 0);

  const subtitle = linkedField
    ? `All ${pkg.lineItems.length} machines for ${linkedField.label} (${linkedField.areaAcres} ${copy("acresLabel")}). Change dates anytime.`
    : pkg.description;

  const requestBundle = async () => {
    setLoading(true);
    const payload: PackageBookingPayload = {
      kind: "seasonal_package",
      packageId: pkg.id,
      seasonId: linkedSeason?.id,
      fieldId: linkedField?.id,
      villageGroupOptIn: villageGroup,
      estimatedTotalInr: totalInr,
      lineItems: pkg.lineItems,
    };
    if (__DEV__) {
      console.log("[AgriGrid] package booking payload", payload);
    }
    await new Promise((r) => setTimeout(r, 500));
    addBooking({
      title: pkg.title,
      status: "pending",
      dateLabel: linkedSeason?.season ?? "Season bundle",
      totalInr,
      fieldLabel: linkedField?.label,
    });
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSubmitted(true);
    setLoading(false);
    setTimeout(() => router.replace("/(tabs)/bookings"), 1400);
  };

  return (
    <ScreenRoot className="bg-background">
      <View className="flex-row items-center justify-between px-5 pb-3 pt-2">
        <IconButton
          icon={ArrowLeft}
          variant="default"
          accessibilityLabel="Back"
          onPress={() => router.back()}
        />
        <AppText variant="label">{copy("seasonalPackage")}</AppText>
        <View className="w-11" />
      </View>

      <AppScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 24 }}
      >
        <View className="gap-3 rounded-lg bg-primary p-5">
          <StatusBadge
            label={`${copy("saveAmount")} ₹${pkg.savingsInr.toLocaleString("en-IN")}`}
            tone="neutral"
            className="self-start bg-white/25"
          />
          <AppText variant="title" className="text-primary-foreground">
            {pkg.title}
          </AppText>
          <AppText variant="body" className="text-primary-foreground/90">
            {subtitle}
          </AppText>
        </View>

        {!linkedSeason ? (
          <Pressable
            onPress={() => router.push("/(tabs)/farm")}
            className="mt-4 rounded-lg border border-warning/40 bg-warning/10 p-4"
          >
            <AppText variant="caption" className="text-warning">
              {copy("noActiveSeason")}
            </AppText>
          </Pressable>
        ) : null}

        <View className="mt-6 gap-4 rounded-lg border border-border bg-surface p-5">
          <AppText variant="subtitle">{copy("whatIncluded")}</AppText>
          {pkg.lineItems.map((line, index) => (
            <View
              key={line.title}
              className={`flex-row items-center justify-between gap-3 ${
                index < pkg.lineItems.length - 1 ? "border-b border-border pb-3" : ""
              }`}
            >
              <View className="flex-1">
                <AppText variant="label">{line.title}</AppText>
                <AppText variant="caption" muted>
                  {line.period}
                </AppText>
              </View>
              <AppText variant="body" muted className="tabular-nums">
                ₹{line.amountInr.toLocaleString("en-IN")}
              </AppText>
            </View>
          ))}
          <View className="flex-row items-end justify-between border-t border-border pt-3">
            <View>
              <AppText variant="label">{copy("bundleTotal")}</AppText>
              <AppText variant="caption" muted className="line-through tabular-nums">
                ₹{pkg.listTotalInr.toLocaleString("en-IN")}
              </AppText>
            </View>
            <AppText variant="subtitle" className="text-primary tabular-nums">
              ₹{totalInr.toLocaleString("en-IN")}
            </AppText>
          </View>
        </View>

        <Collapsible title={copy("villageGroupOption")} className="mt-4">
          <View className="flex-row items-center justify-between gap-3">
            <AppText variant="caption" className="flex-1">
              {copy("villageGroupHint")}
            </AppText>
            <Switch
              value={villageGroup}
              onValueChange={setVillageGroup}
              trackColor={{ true: colors.primary, false: colors.border }}
            />
          </View>
          {villageGroup ? (
            <AppText variant="caption" className="mt-2 text-primary tabular-nums">
              − ₹{pkg.groupDiscountInr.toLocaleString("en-IN")} {copy("villageDiscount").toLowerCase()}
            </AppText>
          ) : null}
        </Collapsible>

        <AppText variant="caption" muted className="mt-4">
          {copy("depositNote")}
        </AppText>

        <View className="mt-6">
          {submitted ? (
            <Banner title={copy("packageRequested")} message={copy("requestSentBody")} />
          ) : (
            <Button
              title={copy("bookBundle")}
              loading={loading}
              onPress={requestBundle}
            />
          )}
        </View>
      </AppScrollView>
    </ScreenRoot>
  );
}