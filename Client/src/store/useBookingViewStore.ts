import { create } from "zustand";

export type VenueViewLevel = "OVERVIEW" | "SECTION" | "SEAT";
export type VenueMode = "backdrop" | "picker";

interface BookingViewState {
  mode: VenueMode;
  level: VenueViewLevel;
  selectedSectionId: string | null;
  hoveredSeatId: string | null;
  focusedSeatId: string | null;
  /** True while a GSAP camera flight is in progress (drives the vignette overlay). */
  isFlying: boolean;
  setMode(mode: VenueMode): void;
  setFlying(flying: boolean): void;
  hoverSeat(seatId: string | null): void;
  selectSection(sectionId: string): void;
  focusSeat(seatId: string): void;
  goBack(): void;
  reset(): void;
}

const transitions: Record<VenueViewLevel, VenueViewLevel> = {
  SEAT: "SECTION",
  SECTION: "OVERVIEW",
  OVERVIEW: "OVERVIEW",
};

export const useBookingViewStore = create<BookingViewState>((set, get) => ({
  mode: "backdrop",
  level: "OVERVIEW",
  selectedSectionId: null,
  hoveredSeatId: null,
  focusedSeatId: null,
  isFlying: false,
  setMode: (mode) => set({ mode }),
  setFlying: (isFlying) => set({ isFlying }),
  hoverSeat: (hoveredSeatId) => set({ hoveredSeatId }),
  selectSection: (sectionId) =>
    set({
      level: "SECTION",
      selectedSectionId: sectionId,
      focusedSeatId: null,
      hoveredSeatId: null,
    }),
  focusSeat: (seatId) => {
    if (get().level !== "SECTION") return;
    set({ level: "SEAT", focusedSeatId: seatId, hoveredSeatId: null });
  },
  goBack: () => {
    const { level } = get();
    const next = transitions[level];
    if (next === "SECTION") {
      set({ level: next, focusedSeatId: null, hoveredSeatId: null });
      return;
    }
    if (next === "OVERVIEW") {
      set({ level: next, selectedSectionId: null, focusedSeatId: null, hoveredSeatId: null });
    }
  },
  reset: () =>
    set({
      level: "OVERVIEW",
      selectedSectionId: null,
      hoveredSeatId: null,
      focusedSeatId: null,
      isFlying: false,
    }),
}));
