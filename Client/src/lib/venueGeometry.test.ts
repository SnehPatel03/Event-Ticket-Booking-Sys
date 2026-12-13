import { describe, expect, it } from "vitest";

import {
  layoutSectionSeats,
  layoutVenue,
  minSeatSpacing,
  overviewCamera,
  sectionCameraPlacement,
} from "./venueGeometry";
import type { EventSection } from "../features/events/types";

function makeSections(count: number): EventSection[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `sec-${index + 1}`,
    name: `Section ${index + 1}`,
    order: index + 1,
    cameraPosition: { x: 0, y: 0, z: 0 },
    cameraTarget: { x: 0, y: 0, z: 0 },
    priceFrom: 1000,
  }));
}

describe("layoutVenue (stadium)", () => {
  const sections = makeSections(20);
  const layout = layoutVenue("STADIUM", sections);

  it("is deterministic — identical inputs produce identical layouts", () => {
    const again = layoutVenue("STADIUM", sections);
    const a = layout.sections.get("sec-1")!;
    const b = again.sections.get("sec-1")!;
    expect(a).toEqual(b);
    expect(layout.sections.size).toBe(again.sections.size);
  });

  it("maps every section and splits 20 sections into two tiers (12 + 8)", () => {
    expect(layout.sections.size).toBe(20);
    const tiers = new Map<number, number>();
    layout.sections.forEach((geometry) => {
      tiers.set(geometry.tier, (tiers.get(geometry.tier) ?? 0) + 1);
    });
    expect(tiers.get(0)).toBe(12);
    expect(tiers.get(1)).toBe(8);
  });

  it("keeps section arcs disjoint (no angular overlap within a tier)", () => {
    const byTier = new Map<number, SectionArc[]>();
    layout.sections.forEach((geometry) => {
      if (!byTier.has(geometry.tier)) byTier.set(geometry.tier, []);
      byTier.get(geometry.tier)!.push(geometry);
    });
    byTier.forEach((geometries) => {
      const sorted = [...geometries].sort((a, b) => a.angleStart - b.angleStart);
      for (let i = 1; i < sorted.length; i += 1) {
        expect(sorted[i].angleStart).toBeGreaterThanOrEqual(sorted[i - 1].angleEnd);
      }
    });
  });

  it("seats every section behind the pitch (radius beyond the pitch bounds)", () => {
    layout.sections.forEach((geometry) => {
      expect(geometry.radiusX).toBeGreaterThan(13);
      expect(geometry.radiusZ).toBeGreaterThan(7.5);
      // Upper tier is further out and higher up.
      if (geometry.tier === 1) {
        expect(geometry.baseY).toBeGreaterThan(4);
      }
    });
  });
});

type SectionArc = ReturnType<typeof layoutVenue>["sections"] extends Map<string, infer T> ? T : never;

describe("layoutSectionSeats", () => {
  const sections = makeSections(4);
  const layout = layoutVenue("STADIUM", sections);
  const geometry = layout.sections.get("sec-1")!;

  it("produces exactly rows × seatsPerRow seats", () => {
    const placements = layoutSectionSeats(geometry);
    expect(placements.length).toBe(geometry.rows * geometry.seatsPerRow);
  });

  it("labels rows A.. and seats 1.. in order", () => {
    const placements = layoutSectionSeats(geometry);
    expect(placements[0].rowLabel).toBe("A");
    expect(placements[0].seatNumber).toBe("1");
    expect(placements[geometry.seatsPerRow].rowLabel).toBe("B");
    expect(placements[geometry.seatsPerRow].seatNumber).toBe("1");
  });

  it("has no overlapping seats: unique positions and healthy spacing", () => {
    const placements = layoutSectionSeats(geometry);
    const keys = new Set(placements.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}`));
    expect(keys.size).toBe(placements.length);
    expect(minSeatSpacing(placements)).toBeGreaterThan(0.5);
  });

  it("rises with every row (deterministic rake)", () => {
    const placements = layoutSectionSeats(geometry);
    for (let row = 1; row < geometry.rows; row += 1) {
      const front = placements[(row - 1) * geometry.seatsPerRow];
      const back = placements[row * geometry.seatsPerRow];
      expect(back.y).toBeGreaterThan(front.y);
    }
  });

  it("orients every seat to face the venue focus point", () => {
    const placements = layoutSectionSeats(geometry);
    placements.forEach((placement) => {
      const focus = geometry.focusPoint;
      const expected = Math.atan2(placement.x - focus.x, placement.z - focus.z) + Math.PI;
      expect(placement.rotation).toBeCloseTo(expected, 2);
    });
  });
});

describe("cameras", () => {
  it("frames a section from outside the back row, looking inward", () => {
    const layout = layoutVenue("STADIUM", makeSections(20));
    const geometry = layout.sections.get("sec-5")!;
    const { position, target } = sectionCameraPlacement(geometry);
    const backRowRadius = Math.hypot(geometry.radiusX + geometry.rows * geometry.rowDepth, geometry.radiusZ + geometry.rows * geometry.rowDepth);
    const positionRadius = Math.hypot(position.x, position.z);
    expect(positionRadius).toBeGreaterThan(backRowRadius * 0.9);
    expect(position.y).toBeGreaterThan(geometry.baseY);
    expect(Math.hypot(target.x, target.z)).toBeLessThan(positionRadius);
  });

  it("gives every venue type a tilted overview above and behind the action", () => {
    (["STADIUM", "AUDITORIUM", "THEATRE"] as const).forEach((venueType) => {
      const camera = overviewCamera(venueType);
      expect(camera.position.y).toBeGreaterThan(5);
      expect(camera.position.z).toBeGreaterThan(0);
    });
  });
});

describe("layoutVenue (auditorium & theatre)", () => {
  it("auditorium keeps a single tier", () => {
    const layout = layoutVenue("AUDITORIUM", makeSections(3));
    expect(layout.tierCount).toBe(1);
    expect(layout.sections.size).toBe(3);
  });

  it("theatre splits sections into stalls and balcony tiers", () => {
    const layout = layoutVenue("THEATRE", makeSections(8));
    expect(layout.tierCount).toBe(2);
  });
});
