import { View } from "react-native";
import { Screen, AppText } from "@/components/ui";
import { HomeGreetingHeader } from "@/components/home/HomeGreetingHeader";
import { QuickActionGrid } from "@/components/home/QuickActionGrid";
import { UpcomingBookingsSection } from "@/components/home/UpcomingBookingsSection";
import { useCopy } from "@/hooks/useCopy";
import { useAppStore } from "@/stores/useAppStore";
import { useFarmerBookings } from "@/hooks/useFarmerBookings";

export default function HomeScreen() {
  const copy = useCopy();
  const profile = useAppStore((s) => s.profile);
  const firstName = profile?.name.split(" ")[0] ?? "Farmer";
  const { bookings } = useFarmerBookings();
  const upcoming = bookings.slice(0, 4);

  return (
    <Screen scroll>
      <HomeGreetingHeader firstName={firstName} />

      <AppText variant="label" className="mb-3 font-sans-medium text-base">
        {copy("quickActions")}
      </AppText>
      <QuickActionGrid />

      <UpcomingBookingsSection items={upcoming} />
    </Screen>
  );
}
