import { View } from "react-native";
import { useRouter } from "expo-router";
import { Package } from "lucide-react-native";
import { Screen, AppText, Card, StatusBadge, EmptyState, StateView, ScreenHeader } from "@/components/ui";
import { usePackages } from "@/hooks/usePackages";
import { useCopy } from "@/hooks/useCopy";

export default function PackagesCatalogueScreen() {
  const router = useRouter();
  const copy = useCopy();
  const { packages, loading, error, reload } = usePackages();

  return (
    <Screen scroll>
      <ScreenHeader icon={Package} title={copy("packageCatalogue")} />

      <StateView loading={loading} error={error} onRetry={reload}>
        {packages.length === 0 ? (
          <EmptyState
            icon={Package}
            title={copy("packageCatalogue")}
            description="No packages from your yard yet."
            fill
          />
        ) : (
          packages.map((pkg) => (
            <Card
              key={pkg.id}
              className="mb-4 overflow-hidden p-0"
              onPress={() => router.push({ pathname: "/packages/[id]", params: { id: pkg.id } })}
            >
              <View className="bg-primary p-5">
                <StatusBadge
                  label={`${copy("saveAmount")} ₹${pkg.savingsInr.toLocaleString("en-IN")}`}
                  tone="info"
                  className="mb-2 bg-white/20"
                />
                <AppText variant="title" className="text-white">
                  {pkg.title}
                </AppText>
                <AppText variant="caption" className="mt-1 text-white/80">
                  {pkg.crop}
                </AppText>
              </View>
              <View className="p-5">
                <AppText variant="body" muted>
                  {pkg.description}
                </AppText>
                <AppText variant="subtitle" className="mt-3 tabular-nums text-primary">
                  ₹{pkg.bundleTotalInr.toLocaleString("en-IN")}
                </AppText>
              </View>
            </Card>
          ))
        )}
      </StateView>
    </Screen>
  );
}