import { create } from "zustand";

export type VenueViewLevel = "OVERVIEW" | "SECTION" | "SEAT";

interface BookingViewState {
  level: VenueViewLevel;
  selectedSectionId: string | null;
  hoveredSeatId: string | null;
  focusedSeatId: string | null;
  selectSection(sectionId: string): void;
  hoverSeat(seatId: string | null): void;
  focusSeat(seatId: string): void;
  goBack(): void;
  reset(): void;
}

export const useBookingViewStore = create<BookingViewState>((set, get) => ({
  level: "OVERVIEW",
  selectedSectionId: null,
  hoveredSeatId: null,
  focusedSeatId: null,
  selectSection(sectionId) {
    set({ level: "SECTION", selectedSectionId: sectionId, focusedSeatId: null });
  },
  hoverSeat(seatId) {
    set({ hoveredSeatId: seatId });
  },
  focusSeat(seatId) {
    set({ level: "SEAT", focusedSeatId: seatId });
  },
  goBack() {
    const { level } = get();
    if (level === "SEAT") set({ level: "SECTION", focusedSeatId: null });
    else if (level === "SECTION") set({ level: "OVERVIEW", selectedSectionId: null });
  },
  reset() {
    set({
      level: "OVERVIEW",
      selectedSectionId: null,
      hoveredSeatId: null,
      focusedSeatId: null,
    });
  },
}));
