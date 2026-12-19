import { useCallback, useMemo, useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { CalendarDays } from "lucide-react-native";
import {
  Screen,
  ScreenHeader,
  EmptyState,
  Banner,
  ChoiceChip,
} from "@/components/ui";
import { BookingListCard } from "@/components/bookings/BookingListCard";
import { useFarmerBookings } from "@/hooks/useFarmerBookings";
import { useCopy } from "@/hooks/useCopy";
import type { FarmerBooking } from "@/lib/booking-types";

type Filter = "all" | FarmerBooking["status"];

const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "confirmed", label: "Confirmed" },
  { id: "in_progress", label: "Active" },
  { id: "completed", label: "Done" },
];

export default function BookingsTabScreen() {
  const router = useRouter();
  const copy = useCopy();
  const { bookings, error, reload } = useFarmerBookings();
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  }, [reload]);

  const filtered = useMemo(() => {
    if (filter === "all") return bookings;
    return bookings.filter((b) => b.status === filter);
  }, [bookings, filter]);

  const pending = bookings.filter((b) => b.status === "pending").length;
  const active = bookings.filter((b) => b.status === "in_progress" || b.status === "confirmed").length;

  return (
    <Screen
      scroll
      refreshing={refreshing}
      onRefresh={onRefresh}
      contentClassName={filtered.length === 0 ? "grow" : undefined}
    >
      <ScreenHeader
        icon={CalendarDays}
        title={copy("upcomingBookings")}
        kpis={[
          { label: "Total", value: String(bookings.length) },
          { label: "Pending", value: String(pending) },
          { label: "Active", value: String(active) },
        ]}
      />

      <View className="mb-4 flex-row flex-wrap gap-2">
        {filters.map((f) => (
          <ChoiceChip
            key={f.id}
            label={f.label}
            selected={filter === f.id}
            onPress={() => setFilter(f.id)}
          />
        ))}
      </View>

      {error ? <Banner title="Could not load" message={error} className="mb-3" /> : null}

      {filtered.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={copy("noBookings")}
          description={copy("bookingsTabSubtitle")}
          actionLabel={copy("bookNow")}
          onAction={() => router.push("/(tabs)/equipment")}
          fill
        />
      ) : (
        <View className="gap-3 pb-6">
          {filtered.map((b) => (
            <BookingListCard key={b.id} booking={b} onPress={() => router.push(`/booking/${b.id}`)} />
          ))}
        </View>
      )}
    </Screen>
  );
}