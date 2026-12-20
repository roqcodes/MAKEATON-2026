"use server";

import { revalidatePath } from "next/cache";

import { createRecordedBooking, listBookingFormOptions } from "@/lib/services/bookings";

export async function fetchBookingFormOptionsAction() {
  return listBookingFormOptions();
}

export async function createRecordedBookingAction(input: {
  customerId: string;
  fieldId: string;
  serviceCatalogItemId: string;
  estimatedQuantity: number;
  channel: "phone" | "whatsapp" | "walk_in" | "mobile";
}) {
  const result = await createRecordedBooking(input);
  if (result.ok) {
    revalidatePath("/bookings");
    revalidatePath("/overview");
  }
  return result;
}
