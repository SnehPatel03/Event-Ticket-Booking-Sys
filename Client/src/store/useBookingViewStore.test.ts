import { beforeEach, describe, expect, it } from "vitest";

import { useBookingViewStore } from "./useBookingViewStore";

describe("useBookingViewStore transitions", () => {
  beforeEach(() => {
    useBookingViewStore.getState().reset();
  });

  it("starts at the overview level", () => {
    const state = useBookingViewStore.getState();
    expect(state.level).toBe("OVERVIEW");
    expect(state.selectedSectionId).toBeNull();
    expect(state.focusedSeatId).toBeNull();
  });

  it("selectSection moves OVERVIEW → SECTION and clears any focused seat", () => {
    useBookingViewStore.getState().selectSection("sec-1");
    const state = useBookingViewStore.getState();
    expect(state.level).toBe("SECTION");
    expect(state.selectedSectionId).toBe("sec-1");
  });

  it("focusSeat only works from SECTION level", () => {
    useBookingViewStore.getState().focusSeat("seat-1");
    expect(useBookingViewStore.getState().level).toBe("OVERVIEW");

    useBookingViewStore.getState().selectSection("sec-1");
    useBookingViewStore.getState().focusSeat("seat-1");
    const state = useBookingViewStore.getState();
    expect(state.level).toBe("SEAT");
    expect(state.focusedSeatId).toBe("seat-1");
  });

  it("goBack walks SEAT → SECTION → OVERVIEW and stops there", () => {
    useBookingViewStore.getState().selectSection("sec-1");
    useBookingViewStore.getState().focusSeat("seat-1");

    useBookingViewStore.getState().goBack();
    expect(useBookingViewStore.getState().level).toBe("SECTION");
    expect(useBookingViewStore.getState().focusedSeatId).toBeNull();
    expect(useBookingViewStore.getState().selectedSectionId).toBe("sec-1");

    useBookingViewStore.getState().goBack();
    expect(useBookingViewStore.getState().level).toBe("OVERVIEW");
    expect(useBookingViewStore.getState().selectedSectionId).toBeNull();

    useBookingViewStore.getState().goBack();
    expect(useBookingViewStore.getState().level).toBe("OVERVIEW");
  });

  it("selecting a different section replaces the current one", () => {
    useBookingViewStore.getState().selectSection("sec-1");
    useBookingViewStore.getState().selectSection("sec-2");
    const state = useBookingViewStore.getState();
    expect(state.level).toBe("SECTION");
    expect(state.selectedSectionId).toBe("sec-2");
  });

  it("reset returns to a clean overview from any level", () => {
    useBookingViewStore.getState().selectSection("sec-1");
    useBookingViewStore.getState().focusSeat("seat-1");
    useBookingViewStore.getState().setFlying(true);
    useBookingViewStore.getState().reset();
    const state = useBookingViewStore.getState();
    expect(state.level).toBe("OVERVIEW");
    expect(state.selectedSectionId).toBeNull();
    expect(state.focusedSeatId).toBeNull();
    expect(state.isFlying).toBe(false);
  });

  it("tracks the hovered seat independently", () => {
    useBookingViewStore.getState().hoverSeat("seat-9");
    expect(useBookingViewStore.getState().hoveredSeatId).toBe("seat-9");
    useBookingViewStore.getState().hoverSeat(null);
    expect(useBookingViewStore.getState().hoveredSeatId).toBeNull();
  });
});
