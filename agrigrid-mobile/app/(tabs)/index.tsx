import { Pressable } from "react-native";
import { useRouter } from "expo-router";
import { Screen, AppText, Card } from "@/components/ui";
import { HomeGreetingHeader } from "@/components/home/HomeGreetingHeader";
import { QuickActionGrid } from "@/components/home/QuickActionGrid";
import { UpcomingBookingsSection } from "@/components/home/UpcomingBookingsSection";
import { useCopy } from "@/hooks/useCopy";
import { useAppStore } from "@/stores/useAppStore";
import { useBookingsStore } from "@/stores/useBookingsStore";

export default function HomeScreen() {
  const router = useRouter();
  const copy = useCopy();
  const profile = useAppStore((s) => s.profile);
  const firstName = profile?.name.split(" ")[0] ?? "Farmer";
  const village = profile?.village ?? "";
  const bookings = useBookingsStore((s) => s.bookings).slice(0, 4);

  return (
    <Screen scroll>
      <HomeGreetingHeader firstName={firstName} village={village} />

      <Pressable onPress={() => router.push("/crops")} accessibilityRole="button">
        <Card className="mb-6 border-primary/15 bg-primary/5">
          <AppText variant="label" className="text-primary">
            {copy("seasonCardTitle")}
          </AppText>
          <AppText variant="caption" className="mt-2">
            {copy("seasonCardBody")}
          </AppText>
        </Card>
      </Pressable>

      <AppText variant="label" className="mb-3">
        {copy("quickActions")}
      </AppText>
      <QuickActionGrid />

      <UpcomingBookingsSection items={bookings} />
    </Screen>
  );
}
