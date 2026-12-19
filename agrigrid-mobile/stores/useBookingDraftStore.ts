import { create } from "zustand";
import type { CatalogItem } from "@/lib/types/catalog";

export type BookingDraft = {
  equipmentId: string;
  fieldId: string;
  fieldLabel: string;
  fieldAcres: number;
  preferredDateLabel: string;
  preferredDateIso: string;
  preferredTime: string;
  preferredTimeWindow: string;
  gateNote?: string;
  estimatedTotalInr: number;
};

type BookingDraftState = {
  draft: Partial<BookingDraft> & { equipmentId?: string };
  startFromEquipment: (item: CatalogItem) => void;
  patch: (patch: Partial<BookingDraft>) => void;
  reset: () => void;
};

export const useBookingDraftStore = create<BookingDraftState>((set) => ({
  draft: {},
  startFromEquipment: (item) =>
    set({
      draft: {
        equipmentId: item.id,
        preferredTime: "07:00",
      },
    }),
  patch: (patch) =>
    set((state) => ({
      draft: { ...state.draft, ...patch },
    })),
  reset: () => set({ draft: {} }),
}));