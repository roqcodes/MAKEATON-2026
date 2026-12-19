import { View, Pressable } from "react-native";
import { AppScrollView } from "@/components/ui/AppScrollView";
import { useRouter } from "expo-router";
import { AppText, Card, StatusBadge, EmptyState } from "@/components/ui";
import { useCopy } from "@/hooks/useCopy";
import { CalendarDays } from "lucide-react-native";
import type { FarmerBooking } from "@/lib/booking-types";

type BookingItem = Pick<FarmerBooking, "id" | "title" | "dateLabel" | "status">;

type UpcomingBookingsSectionProps = {
  items: BookingItem[];
};

export function UpcomingBookingsSection({ items }: UpcomingBookingsSectionProps) {
  const router = useRouter();
  const copy = useCopy();

  return (
    <View className="mt-7">
      <View className="mb-3 flex-row items-center justify-between">
        <AppText variant="label" className="font-sans-medium text-base">
          {copy("upcomingBookings")}
        </AppText>
        {items.length > 0 ? (
          <Pressable onPress={() => router.push("/(tabs)/bookings")} accessibilityRole="button">
            <AppText variant="caption" className="font-sans-medium text-primary">
              {copy("seeAll")}
            </AppText>
          </Pressable>
        ) : null}
      </View>

      {items.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={copy("noBookings")}
          actionLabel={copy("bookNow")}
          onAction={() => router.push("/(tabs)/equipment")}
        />
      ) : (
        <AppScrollView horizontal className="-mx-1">
          {items.map((b) => (
            <Card
              key={b.id}
              className="mr-3.5 w-68 border-2 border-border p-5"
              onPress={() => router.push(`/booking/${b.id}`)}
            >
              <AppText variant="subtitle">{b.title}</AppText>
              <AppText variant="caption" className="mt-1">
                {b.dateLabel}
              </AppText>
              <View className="mt-3 flex-row items-center">
                <StatusBadge
                  label={b.status}
                  tone={b.status === "confirmed" ? "success" : "warning"}
                />
              </View>
            </Card>
          ))}
        </AppScrollView>
      )}
    </View>
  );
}
