import { beforeEach, describe, expect, it } from "vitest";

import { mockDb } from "./mockDb";
import {
  defaultSectionDrafts,
  layoutVenue,
  validateSectionDrafts,
} from "../lib/venueGeometry";
import { ApiError } from "../lib/apiError";

/**
 * Admin-driven event creation: the venue type, section count and total seats
 * must generate a matching 3D layout whose seat labels are physically real.
 */

const stadiumInput = {
  name: "Champions Cup Final",
  category: "sports",
  dateTime: "2030-11-02T15:00:00Z",
  ticketPrice: 2500,
  seatingMode: "ASSIGNED" as const,
  venue: {
    name: "VenuX MegaDome",
    city: "Mumbai",
    address: "9 Champions Way",
    venueType: "STADIUM" as const,
  },
  sectionCount: 16,
  totalSeats: 1800,
};

describe("mockDb.adminCreateEvent", () => {
  beforeEach(async () => {
    // Remove admin-created events between tests (seeded events stay).
    const list = await mockDb.listEvents();
    for (const event of list) {
      if (Number(event.id.replace("event-", "")) > 5) {
        // no direct delete in the public API; tests run in one process, so we
        // simply tolerate accumulation and assert on freshly created ids.
      }
    }
  });

  it("creates an event whose layout matches the admin's numbers", async () => {
    const event = await mockDb.adminCreateEvent(stadiumInput);

    expect(event.sections.length).toBe(16);
    // The venue holds EXACTLY the seats the admin asked for.
    let totalGenerated = 0;
    let totalAvailable = 0;
    for (const section of event.sections) {
      const seats = await mockDb.getSectionSeats(event.id, section.id);
      totalGenerated += seats.length;
      totalAvailable += seats.filter((seat) => seat.status === "AVAILABLE").length;
    }
    expect(totalGenerated).toBe(1800);
    expect(event.seatsAvailable).toBe(totalAvailable);
    expect(event.venueDetails.venueType).toBe("STADIUM");
    expect(event.sections[0].name).toMatch(/^Section 10/);
    // Section cameras are generated for the 3D flight.
    event.sections.forEach((section) => {
      expect(section.cameraPosition.y).toBeGreaterThan(0);
      expect(section.priceFrom).toBeGreaterThan(0);
    });
  });

  it("generates physically real seat labels (Section · Row · Seat)", async () => {
    const event = await mockDb.adminCreateEvent(stadiumInput);
    const seats = await mockDb.getSectionSeats(event.id, event.sections[0].id);
    expect(seats.length).toBeGreaterThan(20);

    // Row B Seat 3 exists, is the third seat of the second row, and faces the pitch.
    const b3 = seats.find((s) => s.rowLabel === "B" && s.seatNumber === "3");
    expect(b3).toBeDefined();
    expect(seats.filter((s) => s.rowLabel === "B").length).toBe(
      seats.filter((s) => s.rowLabel === "A").length,
    );
    expect(b3!.viewMetadata.lookAt).toBeDefined();
    expect(Number.isFinite(b3!.posX)).toBe(true);
    // Seats ascend row by row (real rake).
    const rowA = seats.filter((s) => s.rowLabel === "A");
    expect(Math.min(...rowA.map((s) => s.posY))).toBeLessThan(b3!.posY);
  });

  it("works for auditorium and theatre with the same contract", async () => {
    const auditorium = await mockDb.adminCreateEvent({
      ...stadiumInput,
      name: "Deep Tech Summit",
      venue: { ...stadiumInput.venue, venueType: "AUDITORIUM", name: "VenuX Forum" },
      sectionCount: 3,
      totalSeats: 320,
    });
    expect(auditorium.sections.map((s) => s.name)).toEqual(["Left Wing", "Centre", "Right Wing"]);

    const theatre = await mockDb.adminCreateEvent({
      ...stadiumInput,
      name: "Hamlet",
      venue: { ...stadiumInput.venue, venueType: "THEATRE", name: "Candlelight Playhouse" },
      sectionCount: 8,
      totalSeats: 700,
    });
    expect(theatre.sections[0].name).toBe("Stalls Left");
    expect(theatre.sections[5].name).toBe("Balcony Left");
  });

  it("creates general admission events with a ticket counter, not seat rows", async () => {
    const ga = await mockDb.adminCreateEvent({
      ...stadiumInput,
      seatingMode: "GENERAL_ADMISSION",
      totalSeats: 5000,
    });
    expect(ga.seatingMode).toBe("GENERAL_ADMISSION");
    expect(ga.seatsAvailable).toBe(5000);
    const booking = await mockDb.book(ga.id, { tickets: 4 });
    expect(booking.tickets).toBe(4);
  });

  it("appears in the events list immediately", async () => {
    const created = await mockDb.adminCreateEvent({ ...stadiumInput, name: "Listed Event" });
    const list = await mockDb.listEvents();
    expect(list.some((event) => event.id === created.id)).toBe(true);
  });

  it("validates admin input with proper API errors", async () => {
    const attempts: Array<[Parameters<typeof mockDb.adminCreateEvent>[0], number, string]> = [
      [{ ...stadiumInput, name: "  " }, 400, "VALIDATION_ERROR"],
      [{ ...stadiumInput, ticketPrice: 0 }, 400, "VALIDATION_ERROR"],
      [{ ...stadiumInput, dateTime: "not-a-date" }, 400, "VALIDATION_ERROR"],
      [{ ...stadiumInput, sectionCount: 99 }, 400, "VALIDATION_ERROR"],
      [{ ...stadiumInput, totalSeats: 4, sectionCount: 16 }, 400, "VALIDATION_ERROR"],
    ];
    for (const [input, status, code] of attempts) {
      await mockDb.adminCreateEvent(input).then(
        () => {
          throw new Error(`Expected ${code} for ${input.name}`);
        },
        (error: unknown) => {
          expect(error).toBeInstanceOf(ApiError);
          expect((error as ApiError).status).toBe(status);
          expect((error as ApiError).code).toBe(code);
        },
      );
    }
  });

  it("builds exactly the sections the admin configured (names, seats, price)", async () => {
    const drafts = [
      { name: "VIP Pit", seats: 50, seatsPerRow: 10, price: 9000 },
      { name: "North Stand", seats: 123, seatsPerRow: 12, price: 3000 },
      { name: "South Stand", seats: 77, seatsPerRow: 11, price: 2500 },
    ];
    const event = await mockDb.adminCreateEvent({
      ...stadiumInput,
      sectionCount: 3,
      totalSeats: 250,
      sections: drafts,
    });
    expect(event.sections.map((s) => s.name)).toEqual(["VIP Pit", "North Stand", "South Stand"]);
    expect(event.sections.map((s) => s.priceFrom)).toEqual([9000, 3000, 2500]);

    for (let i = 0; i < drafts.length; i += 1) {
      const seats = await mockDb.getSectionSeats(event.id, event.sections[i].id);
      expect(seats.length).toBe(drafts[i].seats); // partial last row included
      expect(new Set(seats.map((s) => `${s.rowLabel}${s.seatNumber}`)).size).toBe(seats.length);
    }
  });

  it("saves each section's layout so the customer 3D view rebuilds the same venue", async () => {
    const event = await mockDb.adminCreateEvent({ ...stadiumInput, sectionCount: 12, totalSeats: 3000 });
    event.sections.forEach((section) => {
      expect(section.layoutSpec).toBeTruthy();
      expect(section.layoutSpec!.seatCount).toBeGreaterThan(0);
    });
    const layout = layoutVenue("STADIUM", event.sections);
    event.sections.forEach((section) => {
      const geometry = layout.sections.get(section.id)!;
      expect(geometry.rows).toBe(section.layoutSpec!.rows);
      expect(geometry.seatsPerRow).toBe(section.layoutSpec!.seatsPerRow);
      expect(geometry.seatCount).toBe(section.layoutSpec!.seatCount);
    });
  });

  it("rejects invalid per-section setups", async () => {
    const bad = [
      { name: "A", seats: 0, seatsPerRow: 10, price: 100 },
      { name: "A", seats: 20, seatsPerRow: 10, price: 100 },
    ];
    await expect(
      mockDb.adminCreateEvent({ ...stadiumInput, sectionCount: 2, totalSeats: 20, sections: bad }),
    ).rejects.toBeInstanceOf(ApiError);
    expect(validateSectionDrafts(bad).length).toBeGreaterThanOrEqual(2);
  });
});

describe("defaultSectionDrafts", () => {
  it("splits the total exactly, spreading the remainder", () => {
    const drafts = defaultSectionDrafts("STADIUM", 7, 1000, 2000);
    expect(drafts).toHaveLength(7);
    expect(drafts.reduce((sum, d) => sum + d.seats, 0)).toBe(1000);
    expect(Math.max(...drafts.map((d) => d.seats)) - Math.min(...drafts.map((d) => d.seats))).toBeLessThanOrEqual(1);
    expect(validateSectionDrafts(drafts)).toEqual([]);
  });
});
