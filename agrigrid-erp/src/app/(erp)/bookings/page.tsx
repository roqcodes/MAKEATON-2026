import { DispatchBookings } from "@/app/(erp)/bookings/dispatch-bookings";
import { listBookingFormOptions } from "@/lib/services/bookings";

export default async function BookingsPage() {
  const options = await listBookingFormOptions();
  return <DispatchBookings options={options} />;
}
