import { beforeEach, describe, expect, it } from "vitest";

import {
  seatCapFor,
  useBookingWizardStore,
} from "./useBookingWizardStore";

describe("useBookingWizardStore", () => {
  beforeEach(() => {
    localStorage.clear();
    useBookingWizardStore.getState().reset();
  });

  it("starts a fresh draft for a new event but keeps it for the same event", () => {
    const store = useBookingWizardStore.getState();
    store.setDetails({ name: "Aarav", email: "a@b.com", phone: "+91 90000 00000", quantity: 3 });
    store.setSelectedSeatIds(["seat-1"]);
    store.setStep("SEATS");

    store.start("event-9");
    const afterNew = useBookingWizardStore.getState();
    expect(afterNew.step).toBe("DETAILS");
    expect(afterNew.details.quantity).toBe(1);
    expect(afterNew.selectedSeatIds).toEqual([]);

    afterNew.setDetails({ name: "Aarav", email: "a@b.com", phone: "+91 90000 00000", quantity: 2 });
    afterNew.start("event-9");
    expect(useBookingWizardStore.getState().details.quantity).toBe(2);
  });

  it("tracks submission state and errors separately from persisted data", () => {
    const store = useBookingWizardStore.getState();
    store.setSubmitting(true);
    store.fail("SEAT_TAKEN", "Seat gone");
    const state = useBookingWizardStore.getState();
    expect(state.submitting).toBe(true);
    expect(state.lastErrorCode).toBe("SEAT_TAKEN");
    store.clearError();
    expect(useBookingWizardStore.getState().lastErrorCode).toBeNull();
  });

  it("persists only wizard essentials (never holds or submitting flags)", () => {
    const store = useBookingWizardStore.getState();
    store.start("event-1");
    store.setDetails({ name: "Aarav", email: "a@b.com", phone: "+91 90000 00000", quantity: 2 });
    store.setSelectedSeatIds(["seat-a", "seat-b"]);
    store.setStep("SEATS");
    store.setHold({ eventSeatIds: ["seat-a", "seat-b"], expiresAt: new Date().toISOString() });
    store.setSubmitting(true);

    const persisted = JSON.parse(localStorage.getItem("venux-booking-wizard")!).state;
    expect(persisted.eventId).toBe("event-1");
    expect(persisted.step).toBe("SEATS");
    expect(persisted.selectedSeatIds).toEqual(["seat-a", "seat-b"]);
    expect(persisted.hold).toBeUndefined();
    expect(persisted.submitting).toBeUndefined();
  });

  it("resets everything", () => {
    const store = useBookingWizardStore.getState();
    store.start("event-1");
    store.setStep("CONFIRM");
    store.setSelectedSeatIds(["x"]);
    store.reset();
    const state = useBookingWizardStore.getState();
    expect(state.eventId).toBeNull();
    expect(state.step).toBe("DETAILS");
    expect(state.selectedSeatIds).toEqual([]);
  });
});

describe("seatCapFor", () => {
  it("caps the number of pickable seats at the requested quantity and the global max", () => {
    expect(seatCapFor({ name: "", email: "", phone: "", quantity: 4 })).toBe(4);
    expect(seatCapFor({ name: "", email: "", phone: "", quantity: 9 })).toBe(6);
    expect(seatCapFor({ name: "", email: "", phone: "", quantity: 1 })).toBe(1);
  });
});
