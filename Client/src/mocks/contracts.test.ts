import { describe, expect, it } from "vitest";

import booking from "./booking.json";
import events from "./events.json";
import hold from "./hold.json";
import seatsBySection from "./seats-by-section.json";
import {
  bookingSchema,
  eventDetailSchema,
  holdSchema,
  seatSchema,
} from "../lib/api-schemas";
import { listMockEvents } from "./catalog";

describe("mock API contracts", () => {
  it("matches the event detail shape for every mock event", () => {
    expect(events.length).toBeGreaterThanOrEqual(3);
    for (const event of events) {
      expect(eventDetailSchema.parse(event).id).toBe(event.id);
    }
  });

  it("covers stadium, auditorium and theatre venues", () => {
    const types = new Set(
      listMockEvents().map((event) => event.venueDetails.venueType),
    );
    expect(types).toEqual(new Set(["STADIUM", "AUDITORIUM", "THEATRE"]));
  });

  it("matches seat, hold and booking shapes used by the real API", () => {
    const seats = Object.values(seatsBySection).flat();
    expect(seats.length).toBeGreaterThan(1);
    for (const seat of seats) {
      expect(seatSchema.parse(seat).eventSeatId).toBe(seat.eventSeatId);
    }
    expect(holdSchema.parse(hold).eventSeatIds.length).toBeGreaterThan(0);
    expect(bookingSchema.parse(booking).reference).toBeTruthy();
  });
});
