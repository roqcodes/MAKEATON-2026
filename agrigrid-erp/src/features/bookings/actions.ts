"use server";

import { revalidatePath } from "next/cache";

import { createRecordedBooking } from "@/lib/services/bookings";

export async function createRecordedBookingAction(input: {
  customerId: string;
  fieldId: string;
  serviceCatalogItemId?: string;
  assetId?: string;
  estimatedQuantity: number;
  channel: "phone" | "whatsapp" | "walk_in" | "mobile";
  preferredDate?: string;
  preferredTimeWindow?: string;
  notes?: string;
}) {
  const result = await createRecordedBooking(input);
  if (result.ok) {
    revalidatePath("/", "layout");
  }
  return result;
}
