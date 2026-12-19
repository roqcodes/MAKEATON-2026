import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { seedBookings } from "@/data/seed/bookings";
import {
  enrichBooking,
  type FarmerBooking,
  type NewBookingInput,
} from "@/lib/booking-types";

/** @deprecated use FarmerBooking */
export type StoredBooking = FarmerBooking;

type BookingsState = {
  bookings: FarmerBooking[];
  lastRefreshedAt: number | null;
  addBooking: (booking: NewBookingInput) => string;
  getBooking: (id: string) => FarmerBooking | undefined;
  refreshBookings: () => Promise<void>;
};

export const useBookingsStore = create<BookingsState>()(
  persist(
    (set, get) => ({
      bookings: seedBookings,
      lastRefreshedAt: null,
      getBooking: (id) => get().bookings.find((b) => b.id === id),
      addBooking: (input) => {
        const id = `bk-${Date.now()}`;
        const booking = enrichBooking({
          ...input,
          id,
          status: input.status ?? "pending",
        });
        set({ bookings: [booking, ...get().bookings] });
        return id;
      },
      refreshBookings: async () => {
        await new Promise((r) => setTimeout(r, 700));
        set((state) => ({
          lastRefreshedAt: Date.now(),
          bookings: state.bookings.map((b) => enrichBooking(b)),
        }));
      },
    }),
    {
      name: "agrigrid-bookings-v2",
      storage: createJSONStorage(() => AsyncStorage),
      merge: (persisted, current) => {
        const p = persisted as Partial<BookingsState> | undefined;
        if (!p?.bookings?.length) return current;
        return {
          ...current,
          ...p,
          bookings: p.bookings.map((b) => enrichBooking(b as FarmerBooking)),
        };
      },
    },
  ),
);