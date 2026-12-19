import { useCallback, useState } from "react";
import { Pressable, RefreshControl, View } from "react-native";
import { AppScrollView } from "@/components/ui/AppScrollView";
import { useRouter } from "expo-router";
import { CalendarDays } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScreenHeader, AppText, EmptyState } from "@/components/ui";
import { BookingListCard } from "@/components/bookings/BookingListCard";
import { useBookingsStore } from "@/stores/useBookingsStore";
import { useFarmerBookings } from "@/hooks/useFarmerBookings";
import { DemoModeBanner } from "@/components/system/DemoModeBanner";
import { ScreenRoot } from "@/components/layout/ScreenRoot";
import { useCopy } from "@/hooks/useCopy";

export default function BookingsTabScreen() {
  const router = useRouter();
  const copy = useCopy();
  const insets = useSafeAreaInsets();
  const localBookings = useBookingsStore((s) => s.bookings);
  const refreshBookings = useBookingsStore((s) => s.refreshBookings);
  const { bookings, error: liveError, reload: reloadLive, usingLive } = useFarmerBookings(localBookings);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refreshBookings(), reloadLive()]);
    setRefreshing(false);
  }, [refreshBookings, reloadLive]);

  return (
    <ScreenRoot className="bg-background">
      <View className="px-4">
        <ScreenHeader
          title={copy("upcomingBookings")}
          subtitle="Track rental requests and work status."
          trailing={
            <Pressable
              onPress={() => router.push("/invoices")}
              accessibilityRole="button"
              className="rounded-full bg-surface px-3 py-2"
            >
              <AppText variant="caption" className="text-primary">
                {copy("invoicesTitle")}
              </AppText>
            </Pressable>
          }
        />
      </View>

      <AppScrollView
        className="flex-1 px-4"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={{
          paddingBottom: insets.bottom + 16,
          flexGrow: bookings.length === 0 ? 1 : undefined,
        }}
      >
        <DemoModeBanner catalogSource={usingLive ? "live" : "seed"} apiError={liveError} />
        {bookings.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title={copy("noBookings")}
            actionLabel={copy("bookNow")}
            onAction={() => router.push("/(tabs)/equipment")}
          />
        ) : (
          bookings.map((b) => (
            <BookingListCard
              key={b.id}
              booking={b}
              onPress={() => router.push(`/booking/${b.id}`)}
            />
          ))
        )}
        {bookings.length > 0 ? (
          <AppText variant="caption" className="mt-2 text-center text-muted">
            {copy("pullToRefresh")}
          </AppText>
        ) : null}
      </AppScrollView>
    </ScreenRoot>
  );
}