import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import { Leaf } from "lucide-react-native";
import { Screen, AppText } from "@/components/ui";
import { HomeGreetingHeader } from "@/components/home/HomeGreetingHeader";
import { QuickActionGrid } from "@/components/home/QuickActionGrid";
import { UpcomingBookingsSection } from "@/components/home/UpcomingBookingsSection";
import { useCopy } from "@/hooks/useCopy";
import { useAppStore } from "@/stores/useAppStore";
import { useFarmerBookings } from "@/hooks/useFarmerBookings";
import { colors } from "@/constants/theme";

export default function HomeScreen() {
  const router = useRouter();
  const copy = useCopy();
  const profile = useAppStore((s) => s.profile);
  const firstName = profile?.name.split(" ")[0] ?? "Farmer";
  const { bookings } = useFarmerBookings();
  const upcoming = bookings.slice(0, 4);

  return (
    <Screen scroll>
      <HomeGreetingHeader firstName={firstName} />

      <Pressable
        onPress={() => router.push("/crops")}
        accessibilityRole="button"
        className="mb-6 flex-row items-center gap-4 rounded-2xl border-2 border-primary/20 bg-primary/10 p-5 active:opacity-95"
      >
        <View className="h-11 w-11 items-center justify-center rounded-xl bg-primary/15">
          <Leaf size={22} color={colors.primary} />
        </View>
        <View className="flex-1">
          <AppText variant="subtitle" className="text-primary">
            {copy("seasonCardTitle")}
          </AppText>
          <AppText variant="caption" className="mt-1 text-foreground/80">
            {copy("seasonCardBody")}
          </AppText>
        </View>
      </Pressable>

      <AppText variant="label" className="mb-3 font-sans-medium text-base">
        {copy("quickActions")}
      </AppText>
      <QuickActionGrid />

      <UpcomingBookingsSection items={upcoming} />
    </Screen>
  );
}
