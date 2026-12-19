import { View } from "react-native";
import { Banner } from "@/components/ui";
import { useLiveBackend } from "@/constants/app-config";
import { useCopy } from "@/hooks/useCopy";

type SeedDataBannerProps = {
  catalogSource?: "live" | "seed";
  apiError?: string | null;
};

/** Surfaces a real API failure only. Seed/demo banners stay off in the product UI. */
export function DemoModeBanner({ apiError }: SeedDataBannerProps) {
  const copy = useCopy();

  if (apiError && useLiveBackend) {
    return (
      <View className="mb-4">
        <Banner title={copy("liveDataError")} message={apiError} />
      </View>
    );
  }

  return null;
}
