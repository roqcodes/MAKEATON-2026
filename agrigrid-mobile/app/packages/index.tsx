import { View } from "react-native";
import { useRouter } from "expo-router";
import { Package } from "lucide-react-native";
import { Screen, AppText, Card, StatusBadge, EmptyState } from "@/components/ui";
import { seedPackages } from "@/data/seed/packages";
import { useCopy } from "@/hooks/useCopy";
import { useFarmStore } from "@/stores/useFarmStore";

export default function PackagesCatalogueScreen() {
  const router = useRouter();
  const copy = useCopy();
  const seasons = useFarmStore((s) => s.seasons);

  return (
    <Screen scroll>
      <AppText variant="caption" muted className="mb-4">
        Bundled machinery for your crop season. Deposit terms apply at confirmation.
      </AppText>

      {seedPackages.length === 0 ? (
        <EmptyState icon={Package} title={copy("packageCatalogue")} description="No packages yet" />
      ) : (
        seedPackages.map((pkg) => {
          const hasSeason = seasons.some((s) => s.crop === pkg.crop);
          return (
            <Card
              key={pkg.id}
              className="mb-4 overflow-hidden p-0"
              onPress={() =>
                router.push({
                  pathname: "/packages/[id]",
                  params: { id: pkg.id },
                })
              }
            >
              <View className="bg-primary p-5">
                <StatusBadge
                  label={`${copy("saveAmount")} ₹${pkg.savingsInr.toLocaleString("en-IN")}`}
                  tone="info"
                  className="mb-2 bg-white/20"
                />
                <AppText variant="subtitle" className="text-primary-foreground">
                  {pkg.title}
                </AppText>
                <AppText variant="caption" className="mt-1 text-primary-foreground/90">
                  {pkg.description}
                </AppText>
              </View>
              <View className="flex-row items-center justify-between p-4">
                <AppText variant="label" className="text-primary tabular-nums">
                  ₹{pkg.bundleTotalInr.toLocaleString("en-IN")}
                </AppText>
                {!hasSeason ? (
                  <AppText variant="caption" className="max-w-[50%] text-right text-warning">
                    {copy("noActiveSeason")}
                  </AppText>
                ) : (
                  <AppText variant="caption" muted>
                    {pkg.lineItems.length} services
                  </AppText>
                )}
              </View>
            </Card>
          );
        })
      )}
    </Screen>
  );
}