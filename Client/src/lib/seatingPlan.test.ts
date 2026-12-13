import { describe, expect, it } from "vitest";

import {
  autoSectionNames,
  deriveSeatingPlan,
  layoutSectionSeats,
  layoutVenue,
  minSeatSpacing,
  rowLabel,
} from "./venueGeometry";
import type { EventSection } from "../features/events/types";

function makeSections(names: string[]): EventSection[] {
  return names.map((name, index) => ({
    id: `sec-${index + 1}`,
    name,
    order: index + 1,
    cameraPosition: { x: 0, y: 0, z: 0 },
    cameraTarget: { x: 0, y: 0, z: 0 },
    priceFrom: 1000,
  }));
}

describe("deriveSeatingPlan", () => {
  it("is deterministic for the same admin input", () => {
    const a = deriveSeatingPlan("STADIUM", 16, 1800);
    const b = deriveSeatingPlan("STADIUM", 16, 1800);
    expect(a).toEqual(b);
  });

  it("produces a layout close to the requested capacity", () => {
    const plan = deriveSeatingPlan("STADIUM", 16, 1800);
    expect(plan.actualTotalSeats).toBeGreaterThanOrEqual(1800 * 0.85);
    expect(plan.actualTotalSeats).toBeLessThanOrEqual(1800 * 1.15);
  });

  it("splits sections across tiers like the blueprint (stadium 60/40)", () => {
    const plan = deriveSeatingPlan("STADIUM", 20, 3000);
    expect(plan.sectionsByTier[0]).toBe(12);
    expect(plan.sectionsByTier[1]).toBe(8);
  });

  it("keeps every section small enough to be a real section (rows, seats/row)", () => {
    const plan = deriveSeatingPlan("THEATRE", 8, 900);
    plan.rowsByTier.forEach((rows) => expect(rows).toBeGreaterThanOrEqual(2));
    plan.seatsPerRowByTier.forEach((seats) => expect(seats).toBeGreaterThanOrEqual(4));
  });

  it("scales the bowl so seats keep real spacing in huge venues", () => {
    const small = deriveSeatingPlan("STADIUM", 20, 2000);
    const huge = deriveSeatingPlan("STADIUM", 20, 20000);
    expect(huge.radiusScale).toBeGreaterThanOrEqual(small.radiusScale);
    expect(huge.radiusScale).toBeLessThanOrEqual(2.6);
  });

  it("works for every venue type with the same API", () => {
    (["STADIUM", "AUDITORIUM", "THEATRE"] as const).forEach((venueType) => {
      const plan = deriveSeatingPlan(venueType, 6, 700);
      expect(plan.actualTotalSeats).toBeGreaterThan(0);
      expect(plan.sectionsByTier.reduce((a, b) => a + b, 0)).toBe(6);
    });
  });

  it("clamps absurd admin input instead of crashing", () => {
    const plan = deriveSeatingPlan("STADIUM", 999, 99_999_999);
    expect(plan.sectionsByTier.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(40);
    expect(plan.actualTotalSeats).toBeLessThanOrEqual(40 * 26 * 24);
  });
});

describe("layoutVenue with an admin seating plan", () => {
  const plan = deriveSeatingPlan("STADIUM", 16, 1800);
  const names = autoSectionNames("STADIUM", 16, plan.sectionsByTier);
  const layout = layoutVenue("STADIUM", makeSections(names), plan);

  it("gives every section the plan's rows and seats per row", () => {
    layout.sections.forEach((geometry) => {
      const expectedRows = plan.rowsByTier[geometry.tier];
      const expectedSeats = plan.seatsPerRowByTier[geometry.tier];
      expect(geometry.rows).toBe(expectedRows);
      expect(geometry.seatsPerRow).toBe(expectedSeats);
    });
  });

  it("still produces non-overlapping, well-spaced physical seats", () => {
    const geometry = layout.sections.get("sec-1")!;
    const placements = layoutSectionSeats(geometry);
    expect(placements.length).toBe(geometry.rows * geometry.seatsPerRow);
    expect(minSeatSpacing(placements)).toBeGreaterThan(0.6);
  });

  it("labels rows and seats exactly like the physical venue", () => {
    const geometry = layout.sections.get("sec-1")!;
    const placements = layoutSectionSeats(geometry);
    // Row B, Seat 3 must exist and be the 3rd seat of the second row.
    const b3 = placements.find(
      (seat) => seat.rowLabel === "B" && seat.seatNumber === "3",
    );
    expect(b3).toBeDefined();
    expect(placements[geometry.seatsPerRow + 2]).toEqual(b3);
  });
});

describe("autoSectionNames", () => {
  it("names stadium blocks 101… lower tier and 201… upper tier", () => {
    const plan = deriveSeatingPlan("STADIUM", 20, 3000);
    const names = autoSectionNames("STADIUM", 20, plan.sectionsByTier);
    expect(names[0]).toBe("Section 101");
    expect(names[11]).toBe("Section 112");
    expect(names[12]).toBe("Section 201");
    expect(names[19]).toBe("Section 208");
  });

  it("names auditorium wings and theatre stalls/boxes/balcony", () => {
    expect(autoSectionNames("AUDITORIUM", 3)).toEqual(["Left Wing", "Centre", "Right Wing"]);
    expect(autoSectionNames("THEATRE", 8)).toEqual([
      "Stalls Left", "Stalls Centre", "Stalls Right", "Box Left", "Box Right",
      "Balcony Left", "Balcony Centre", "Balcony Right",
    ]);
  });
});

describe("rowLabel", () => {
  it("labels rows A..Z then AA, AB… like real venues", () => {
    expect(rowLabel(0)).toBe("A");
    expect(rowLabel(1)).toBe("B");
    expect(rowLabel(25)).toBe("Z");
    expect(rowLabel(26)).toBe("AA");
    expect(rowLabel(27)).toBe("AB");
  });
});
