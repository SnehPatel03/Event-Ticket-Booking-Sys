import { beforeEach, describe, expect, it } from "vitest";

import { useBookingViewStore } from "./useBookingViewStore";

describe("useBookingViewStore", () => {
  beforeEach(() => {
    useBookingViewStore.getState().reset();
  });

  it("flies from overview to section to seat and back again", () => {
    useBookingViewStore.getState().selectSection("section-128");
    expect(useBookingViewStore.getState()).toMatchObject({
      level: "SECTION",
      selectedSectionId: "section-128",
    });
    useBookingViewStore.getState().focusSeat("seat-12");
    expect(useBookingViewStore.getState()).toMatchObject({
      level: "SEAT",
      focusedSeatId: "seat-12",
    });
    useBookingViewStore.getState().goBack();
    expect(useBookingViewStore.getState().level).toBe("SECTION");
    useBookingViewStore.getState().goBack();
    expect(useBookingViewStore.getState()).toMatchObject({
      level: "OVERVIEW",
      selectedSectionId: null,
    });
  });
});
