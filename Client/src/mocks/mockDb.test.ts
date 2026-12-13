import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { mockDb } from "./mockDb";
import { HOLD_MINUTES, MAX_TICKETS_PER_BOOKING } from "../lib/constants";
import { ApiError } from "../lib/apiError";

/**
 * Contract tests: the mock API must behave exactly like the real one,
 * including error shapes and business rules.
 */

function expectApiError(promise: Promise<unknown>, status: number, code: string) {
  return promise.then(
    () => {
      throw new Error(`Expected an ApiError ${code}`);
    },
    (error: unknown) => {
      expect(error).toBeInstanceOf(ApiError);
      const apiError = error as ApiError;
      expect(apiError.status).toBe(status);
      expect(apiError.code).toBe(code);
      expect(apiError.message).toBeTruthy();
    },
  );
}

describe("mockDb events", () => {
  it("serves the seeded event with the exact API shape", async () => {
    const event = await mockDb.getEvent("event-1");
    expect(event).toMatchObject({
      id: "event-1",
      eventCode: "EVT-VENUX-001",
      name: "VenuX Arena Show",
      seatingMode: "ASSIGNED",
      venueDetails: {
        name: "VenuX Arena",
        city: expect.any(String),
        address: expect.any(String),
        venueType: "STADIUM",
      },
      layout: { modelUrl: expect.any(String) },
      sections: expect.any(Array),
    });
    expect(event.sections.length).toBe(20);
    event.sections.forEach((section) => {
      expect(section).toMatchObject({
        id: expect.any(String),
        name: expect.any(String),
        order: expect.any(Number),
        cameraPosition: { x: expect.any(Number), y: expect.any(Number), z: expect.any(Number) },
        cameraTarget: { x: expect.any(Number), y: expect.any(Number), z: expect.any(Number) },
        priceFrom: expect.any(Number),
      });
    });
  });

  it("covers all three venue types across the seeded events", async () => {
    const events = await mockDb.listEvents();
    const venueTypes = new Set(events.map((event) => event.venueDetails.venueType));
    expect(venueTypes).toEqual(new Set(["STADIUM", "AUDITORIUM", "THEATRE"]));
    expect(events.some((event) => event.seatingMode === "GENERAL_ADMISSION")).toBe(true);
  });

  it("404s for unknown events with the standard error shape", async () => {
    await expectApiError(mockDb.getEvent("does-not-exist"), 404, "EVENT_NOT_FOUND");
  });
});

describe("mockDb seats", () => {
  it("returns section seats matching the Seat shape, with view metadata", async () => {
    const event = await mockDb.getEvent("event-1");
    const section = event.sections[0];
    const seats = await mockDb.getSectionSeats(event.id, section.id);
    expect(seats.length).toBeGreaterThan(10);
    seats.forEach((seat) => {
      expect(seat).toMatchObject({
        eventSeatId: expect.any(String),
        rowLabel: expect.any(String),
        seatNumber: expect.any(String),
        posX: expect.any(Number),
        posY: expect.any(Number),
        posZ: expect.any(Number),
        rotation: expect.any(Number),
        status: expect.stringMatching(/^(AVAILABLE|HELD|SOLD)$/),
        price: expect.any(Number),
        heldByMe: expect.any(Boolean),
        viewMetadata: { eyeHeight: expect.any(Number), lookAt: expect.any(Object) },
      });
    });
  });

  it("fetches a single seat by id", async () => {
    const event = await mockDb.getEvent("event-1");
    const seats = await mockDb.getSectionSeats("event-1", event.sections[0].id);
    const seat = await mockDb.getSeat("event-1", seats[0].eventSeatId);
    expect(seat.eventSeatId).toBe(seats[0].eventSeatId);
  });

  it("404s for unknown sections", async () => {
    await expectApiError(mockDb.getSectionSeats("event-1", "nope"), 404, "SECTION_NOT_FOUND");
  });
});

describe("mockDb holds", () => {
  let availableSeats: string[] = [];

  beforeEach(async () => {
    await mockDb.cancelHold("event-1");
    const seats = await mockDb.getSectionSeats("event-1", "event-1-sec-3");
    availableSeats = seats.filter((s) => s.status === "AVAILABLE").map((s) => s.eventSeatId);
  });

  afterEach(async () => {
    await mockDb.cancelHold("event-1");
  });

  it("creates a hold expiring in HOLD_MINUTES and marks seats as mine", async () => {
    const seatIds = availableSeats.slice(0, 2);
    const hold = await mockDb.createHold("event-1", seatIds);
    expect(hold.eventSeatIds).toEqual(seatIds);
    const remaining = Date.parse(hold.expiresAt) - Date.now();
    expect(remaining).toBeGreaterThan((HOLD_MINUTES - 1) * 60_000);
    expect(remaining).toBeLessThanOrEqual(HOLD_MINUTES * 60_000);

    const mine = await mockDb.getMyHold("event-1");
    expect(mine?.eventSeatIds).toEqual(seatIds);

    const seats = await mockDb.getSectionSeats("event-1", "event-1-sec-3");
    seats
      .filter((seat) => seatIds.includes(seat.eventSeatId))
      .forEach((seat) => {
        expect(seat.status).toBe("HELD");
        expect(seat.heldByMe).toBe(true);
      });
  });

  it("re-holds release the previous hold's seats", async () => {
    await mockDb.createHold("event-1", availableSeats.slice(0, 1));
    const next = availableSeats.slice(1, 3);
    await mockDb.createHold("event-1", next);
    const hold = await mockDb.getMyHold("event-1");
    expect(hold?.eventSeatIds).toEqual(next);
  });

  it("rejects holds over MAX_TICKETS_PER_BOOKING with 422", async () => {
    const tooMany = availableSeats.slice(0, MAX_TICKETS_PER_BOOKING + 1);
    expect(tooMany.length).toBe(MAX_TICKETS_PER_BOOKING + 1);
    await expectApiError(mockDb.createHold("event-1", tooMany), 422, "MAX_TICKETS_PER_BOOKING");
  });

  it("rejects holds on taken seats with 409 naming the seats", async () => {
    const target = availableSeats[0];
    mockDb.holdSeatAsOtherUser("event-1", target);
    await expectApiError(mockDb.createHold("event-1", [target]), 409, "SEAT_TAKEN");
  });

  it("releases seats on cancel", async () => {
    const seatIds = availableSeats.slice(0, 1);
    await mockDb.createHold("event-1", seatIds);
    await mockDb.cancelHold("event-1");
    expect(await mockDb.getMyHold("event-1")).toBeNull();
    const seats = await mockDb.getSectionSeats("event-1", "event-1-sec-3");
    const seat = seats.find((s) => s.eventSeatId === seatIds[0])!;
    expect(seat.status).toBe("AVAILABLE");
  });
});

describe("mockDb bookings", () => {
  afterEach(async () => {
    await mockDb.cancelHold("event-1");
  });

  it("books held seats, marks them sold and returns the full Booking shape", async () => {
    const seats = await mockDb.getSectionSeats("event-1", "event-1-sec-4");
    const available = seats.filter((s) => s.status === "AVAILABLE").map((s) => s.eventSeatId);
    const seatIds = available.slice(0, 2);
    await mockDb.createHold("event-1", seatIds);

    const booking = await mockDb.book("event-1", { eventSeatIds: seatIds });
    expect(booking).toMatchObject({
      id: expect.any(String),
      reference: expect.stringMatching(/^VX-/),
      status: "CONFIRMED",
      tickets: 2,
      totalPrice: expect.any(Number),
      bookedAt: expect.any(String),
      canCancel: true,
      event: expect.any(Object),
      venue: expect.any(Object),
      seats: expect.any(Array),
    });
    expect(booking.seats.map((s) => s.eventSeatId).sort()).toEqual([...seatIds].sort());

    // Hold consumed, seats sold.
    expect(await mockDb.getMyHold("event-1")).toBeNull();
    const after = await mockDb.getSectionSeats("event-1", "event-1-sec-4");
    after
      .filter((seat) => seatIds.includes(seat.eventSeatId))
      .forEach((seat) => expect(seat.status).toBe("SOLD"));

    // Cancelling restores the seats.
    const cancelled = await mockDb.cancelBooking(booking.id);
    expect(cancelled.status).toBe("CANCELLED");
    expect(cancelled.canCancel).toBe(false);
    const restored = await mockDb.getSectionSeats("event-1", "event-1-sec-4");
    restored
      .filter((seat) => seatIds.includes(seat.eventSeatId))
      .forEach((seat) => expect(seat.status).toBe("AVAILABLE"));
  });

  it("refuses to book without an active hold (422 HOLD_EXPIRED)", async () => {
    await mockDb.cancelHold("event-1");
    await expectApiError(
      mockDb.book("event-1", { eventSeatIds: ["event-1-sec-1-r0"] }),
      422,
      "HOLD_EXPIRED",
    );
  });

  it("refuses GA bookings over the cap with 422", async () => {
    await expectApiError(
      mockDb.book("event-2", { tickets: MAX_TICKETS_PER_BOOKING + 1 }),
      422,
      "MAX_TICKETS_PER_BOOKING",
    );
  });

  it("books GA events by ticket count", async () => {
    const booking = await mockDb.book("event-2", { tickets: 3 });
    expect(booking.tickets).toBe(3);
    expect(booking.seats).toEqual([]);
    expect(booking.totalPrice).toBe(3 * 1500);
  });

  it("lists and fetches bookings", async () => {
    const list = await mockDb.listBookings();
    expect(list.length).toBeGreaterThan(0);
    const fetched = await mockDb.getBooking(list[0].id);
    expect(fetched.id).toBe(list[0].id);
  });
});
