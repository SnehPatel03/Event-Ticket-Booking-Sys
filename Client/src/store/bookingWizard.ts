import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { ApiSeat } from "../api/client";

export interface BookingDetails {
  quantity: number;
}

interface BookingWizardState {
  eventId: string | null;
  step: 1 | 2 | 3;
  quantity: number;
  sectionId: string | null;
  selectedSeats: ApiSeat[];
  begin(eventId: string): void;
  setStep(step: 1 | 2 | 3): void;
  setQuantity(quantity: number): void;
  setSection(sectionId: string | null): void;
  setSelectedSeats(seats: ApiSeat[]): void;
  reset(): void;
}

const emptyState = {
  eventId: null,
  step: 1 as const,
  quantity: 1,
  sectionId: null,
  selectedSeats: [] as ApiSeat[],
};

export const useBookingWizardStore = create<BookingWizardState>()(
  persist(
    (set) => ({
      ...emptyState,
      begin(eventId) {
        set((state) => state.eventId === eventId ? {} : { ...emptyState, eventId });
      },
      setStep(step) { set({ step }); },
      setQuantity(quantity) { set({ quantity }); },
      setSection(sectionId) { set({ sectionId }); },
      setSelectedSeats(selectedSeats) { set({ selectedSeats }); },
      reset() { set(emptyState); },
    }),
    {
      name: "venux-booking-wizard",
      storage: createJSONStorage(() => sessionStorage),
      partialize: ({ eventId, step, quantity, sectionId, selectedSeats }) => ({ eventId, step, quantity, sectionId, selectedSeats }),
    },
  ),
);
