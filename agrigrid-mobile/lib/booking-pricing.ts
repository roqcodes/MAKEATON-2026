import type { CatalogItem } from "@/lib/types/catalog";
import type { BookingDraft } from "@/stores/useBookingDraftStore";

export function estimateBookingTotal(
  item: CatalogItem,
  fieldAcres: number,
): { subtotal: number; discount: number; total: number; hours?: number } {
  if (item.unit === "acre") {
    const subtotal = Math.round(item.priceInr * fieldAcres);
    const discount = Math.round(subtotal * 0.08);
    return { subtotal, discount, total: subtotal - discount };
  }
  if (item.unit === "day") {
    const subtotal = item.priceInr;
    return { subtotal, discount: 0, total: subtotal };
  }
  const hours = Math.max(4, Math.ceil(fieldAcres * 1.6));
  const subtotal = item.priceInr * hours;
  const discount = 450;
  return { subtotal, discount, total: subtotal - discount, hours };
}

export function isDraftComplete(
  draft: Partial<BookingDraft>,
): draft is BookingDraft {
  return Boolean(
    draft.equipmentId &&
      draft.fieldId &&
      draft.fieldLabel &&
      draft.preferredDateLabel &&
      draft.preferredDateIso &&
      draft.preferredTime &&
      draft.preferredTimeWindow &&
      draft.estimatedTotalInr,
  );
}