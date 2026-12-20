import { BookingsScreen } from "@/app/(erp)/bookings/bookings-screen";
import { listBookingFormOptions, listRecordedBookings } from "@/lib/services/bookings";

export default async function BookingsPage() {
  const [recorded, options] = await Promise.all([listRecordedBookings(), listBookingFormOptions()]);
  return <BookingsScreen recorded={recorded} options={options} />;
}