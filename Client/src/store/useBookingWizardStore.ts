import { create } from "zustand";
import { persist } from "zustand/middleware";

import { MAX_TICKETS_PER_BOOKING } from "../lib/constants";
import type { Hold } from "../features/booking/types";

export type WizardStep = "DETAILS" | "SEATS" | "REVIEW" | "CONFIRM";

export interface BookingDraft {
  name: string;
  email: string;
  phone: string;
  quantity: number;
}

interface BookingWizardState {
  eventId: string | null;
  step: WizardStep;
  details: BookingDraft;
  selectedSeatIds: string[];
  /** Always refreshed from the server — never persisted. */
  hold: Hold | null;
  submitting: boolean;
  lastErrorCode: string | null;
  lastErrorMessage: string | null;
  start(eventId: string): void;
  setDetails(details: BookingDraft): void;
  setSelectedSeatIds(seatIds: string[]): void;
  setStep(step: WizardStep): void;
  setHold(hold: Hold | null): void;
  setSubmitting(submitting: boolean): void;
  fail(code: string, message: string): void;
  clearError(): void;
  reset(): void;
}

const emptyDraft: BookingDraft = {
  name: "",
  email: "",
  phone: "",
  quantity: 1,
};

export const useBookingWizardStore = create<BookingWizardState>()(
  persist(
    (set, get) => ({
      eventId: null,
      step: "DETAILS",
      details: emptyDraft,
      selectedSeatIds: [],
      hold: null,
      submitting: false,
      lastErrorCode: null,
      lastErrorMessage: null,
      start: (eventId) => {
        if (get().eventId !== eventId) {
          set({
            eventId,
            step: "DETAILS",
            details: emptyDraft,
            selectedSeatIds: [],
            hold: null,
            submitting: false,
            lastErrorCode: null,
            lastErrorMessage: null,
          });
        }
      },
      setDetails: (details) => set({ details }),
      setSelectedSeatIds: (selectedSeatIds) => set({ selectedSeatIds }),
      setStep: (step) => set({ step }),
      setHold: (hold) => set({ hold }),
      setSubmitting: (submitting) => set({ submitting }),
      fail: (lastErrorCode, lastErrorMessage) => set({ lastErrorCode, lastErrorMessage }),
      clearError: () => set({ lastErrorCode: null, lastErrorMessage: null }),
      reset: () =>
        set({
          eventId: null,
          step: "DETAILS",
          details: emptyDraft,
          selectedSeatIds: [],
          hold: null,
          submitting: false,
          lastErrorCode: null,
          lastErrorMessage: null,
        }),
    }),
    {
      name: "venux-booking-wizard",
      // Holds and in-flight flags always come from the server / current session.
      partialize: (state) => ({
        eventId: state.eventId,
        step: state.step,
        details: state.details,
        selectedSeatIds: state.selectedSeatIds,
      }),
    },
  ),
);

/** The maximum number of seats a user may pick for the current draft. */
export function seatCapFor(details: BookingDraft): number {
  return Math.min(MAX_TICKETS_PER_BOOKING, Math.max(1, details.quantity));
}
