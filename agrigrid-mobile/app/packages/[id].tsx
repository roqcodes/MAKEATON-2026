import { useMemo, useState } from "react";
import { View, Switch } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { AppText, Button, Banner, Collapsible, IconButton, StatusBadge, StateView } from "@/components/ui";
import { ScreenRoot } from "@/components/layout/ScreenRoot";
import { useCopy } from "@/hooks/useCopy";
import { useFields } from "@/hooks/useFields";
import { useSeasons } from "@/hooks/useSeasons";
import { usePackages } from "@/hooks/usePackages";
import { useAuthStore } from "@/stores/useAuthStore";
import { enrollInPackage } from "@/lib/api/packages-live";
import { colors } from "@/constants/theme";

export default function PackageDetailScreen() {
  const { id, seasonId } = useLocalSearchParams<{ id: string; seasonId?: string }>();
  const router = useRouter();
  const copy = useCopy();
  const insets = useSafeAreaInsets();
  const customerId = useAuthStore((s) => s.customerId);
  const { packages, loading } = usePackages();
  const { seasons } = useSeasons();
  const { fields } = useFields();

  const pkg = packages.find((p) => p.id === id);
  const [villageGroup, setVillageGroup] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const linkedSeason = useMemo(() => {
    if (seasonId) return seasons.find((s) => s.id === seasonId);
    if (!pkg) return undefined;
    return seasons.find((s) => s.crop === pkg.crop && s.status === "active");
  }, [seasonId, seasons, pkg]);

  const linkedField = linkedSeason ? fields.find((f) => f.id === linkedSeason.fieldId) : undefined;

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <AppText muted>Loading…</AppText>
      </View>
    );
  }

  if (!pkg) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <AppText>Package not found</AppText>
        <Button title="Back" className="mt-4" onPress={() => router.back()} />
      </View>
    );
  }

  const totalInr = pkg.bundleTotalInr - (villageGroup ? pkg.groupDiscountInr : 0);

  const requestBundle = async () => {
    let linkedId = customerId;
    if (!linkedId) {
      await useAuthStore.getState().refreshProfileLink();
      linkedId = useAuthStore.getState().customerId;
    }
    if (!linkedId) {
      setError(useAuthStore.getState().authError ?? "Sign in to request a package");
      return;
    }
    setSaving(true);
    setError(null);
    const result = await enrollInPackage({
      customerId: linkedId,
      packageId: pkg.id,
      seasonId: linkedSeason?.id,
      villageGroupOptIn: villageGroup,
      estimatedTotalInr: totalInr,
    });
    setSaving(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSubmitted(true);
    setTimeout(() => router.replace("/(tabs)/bookings"), 1400);
  };

  return (
    <ScreenRoot className="bg-background">
      <View className="flex-row items-center justify-between px-5 pb-3 pt-2">
        <IconButton icon={ArrowLeft} variant="default" accessibilityLabel="Back" onPress={() => router.back()} />
        <AppText variant="label">{pkg.title}</AppText>
        <View className="w-11" />
      </View>

      <View className="flex-1 px-5" style={{ paddingBottom: insets.bottom + 24 }}>
        <StatusBadge label={pkg.crop} tone="info" className="mb-3 self-start" />
        <AppText variant="title">{pkg.title}</AppText>
        <AppText variant="body" muted className="mt-2">
          {linkedField
            ? `For ${linkedField.label} (${linkedField.areaAcres} ac). Yard confirms dates after request.`
            : pkg.description}
        </AppText>

        <View className="mt-6 rounded-2xl border-2 border-border bg-surface p-5">
          {pkg.lineItems.map((line) => (
            <View key={line.id} className="mb-3 flex-row justify-between gap-2">
              <AppText variant="label" className="flex-1">
                {line.title}
              </AppText>
              <AppText variant="caption" className="tabular-nums">
                ₹{line.amountInr.toLocaleString("en-IN")}
              </AppText>
            </View>
          ))}
          <View className="mt-2 border-t border-border pt-3">
            <AppText variant="subtitle" className="text-primary tabular-nums">
              ₹{totalInr.toLocaleString("en-IN")}
            </AppText>
          </View>
        </View>

        <Collapsible title={copy("villageGroupOption")} className="mt-4">
          <View className="flex-row items-center justify-between">
            <AppText variant="caption" muted className="flex-1 pr-3">
              {copy("villageGroupHint")}
            </AppText>
            <Switch
              value={villageGroup}
              onValueChange={setVillageGroup}
              trackColor={{ true: colors.primary, false: colors.border }}
            />
          </View>
        </Collapsible>

        {error ? <Banner title="Request failed" message={error} className="mt-4" /> : null}
        {submitted ? (
          <Banner title="Request sent" message="Yard staff will confirm your seasonal bundle." className="mt-6" />
        ) : (
          <Button title="Request package" size="lg" className="mt-6" loading={saving} onPress={requestBundle} />
        )}
      </View>
    </ScreenRoot>
  );
}