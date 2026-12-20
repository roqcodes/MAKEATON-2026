import { redirect } from "next/navigation";

/** Intake hidden from nav; record demand on Bookings. */
export default function EnquiriesRedirectPage() {
  redirect("/bookings");
}