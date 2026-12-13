import type { EventSection, VenueType } from "../features/events/types";

/**
 * Deterministic venue layout math.
 *
 * Every 3D scene and every mock seat position is derived from these pure
 * functions, so the procedural scene, the mock API data and the Fallback2D
 * seat map always agree. No randomness anywhere.
 */

export interface SectionArcGeometry {
  sectionId: string;
  tier: number;
  /** Arc angles in radians. Angle 0 points at +Z (the "front" of the venue). */
  angleStart: number;
  angleEnd: number;
  centerAngle: number;
  /** Ellipse semi-axes of the section front row. */
  radiusX: number;
  radiusZ: number;
  /** Elevation of the front row. */
  baseY: number;
  rowRise: number;
  rowDepth: number;
  rows: number;
  seatsPerRow: number;
  focusPoint: { x: number; y: number; z: number };
  /** World position for the floating section label. */
  labelPosition: { x: number; y: number; z: number };
  /** Curved rows used by the auditorium's fixed-width, raked seating blocks. */
  auditoriumRows?: AuditoriumRowLayout[];
}

export interface AuditoriumRowLayout {
  rowIndex: number;
  radius: number;
  centerZ: number;
  stageCenterZ: number;
  y: number;
  leftX: number;
  rightX: number;
  bow: number;
  seatsPerRow: number;
}

export interface VenueLayout {
  venueType: VenueType;
  sections: Map<string, SectionArcGeometry>;
  tierCount: number;
}

interface TierParams {
  radiusX: number;
  radiusZ: number;
  baseY: number;
  rowRise: number;
  rowDepth: number;
  rows: number;
  seatsPerRow: number;
}

interface VenueBlueprint {
  tiers: TierParams[];
  /** How the sorted sections are split across tiers (fractions summing to 1). */
  tierSplit: number[];
  /** Total angular sweep the sections occupy (radians). 2π for a bowl. */
  sweep: number;
  /** Radians of aisle gap between neighbouring sections, per tier. */
  aisleGap: number;
  focusPoint: { x: number; y: number; z: number };
}

export const VENUE_BLUEPRINTS: Record<VenueType, VenueBlueprint> = {
  STADIUM: {
    tiers: [
      { radiusX: 21.5, radiusZ: 17.5, baseY: 1.6, rowRise: 0.55, rowDepth: 0.9, rows: 6, seatsPerRow: 14 },
      { radiusX: 29.5, radiusZ: 25.5, baseY: 7.4, rowRise: 0.82, rowDepth: 1.05, rows: 4, seatsPerRow: 14 },
    ],
    tierSplit: [0.6, 0.4],
    sweep: Math.PI * 2,
    aisleGap: 0.055,
    focusPoint: { x: 0, y: 1.5, z: 0 },
  },
  AUDITORIUM: {
    tiers: [
      { radiusX: 15, radiusZ: 13, baseY: 0.4, rowRise: 0.42, rowDepth: 0.95, rows: 9, seatsPerRow: 12 },
    ],
    tierSplit: [1],
    sweep: Math.PI * 1.05,
    aisleGap: 0.075,
    focusPoint: { x: 0, y: 2.2, z: -10 },
  },
  THEATRE: {
    tiers: [
      { radiusX: 10.5, radiusZ: 9, baseY: 0.3, rowRise: 0.24, rowDepth: 0.8, rows: 7, seatsPerRow: 10 },
      { radiusX: 14.5, radiusZ: 13, baseY: 3.8, rowRise: 0.42, rowDepth: 0.85, rows: 4, seatsPerRow: 10 },
    ],
    tierSplit: [0.6, 0.4],
    sweep: Math.PI * 0.95,
    aisleGap: 0.08,
    focusPoint: { x: 0, y: 1.6, z: -8 },
  },
};

function assignTiers(sectionCount: number, blueprint: VenueBlueprint): number[] {
  const tierOfSection: number[] = [];
  let tierIndex = 0;
  let remaining = sectionCount;
  for (let i = 0; i < sectionCount; i += 1) {
    // Only promote to the next tier once the current tier has its share.
    const share = Math.round(sectionCount * blueprint.tierSplit[tierIndex]);
    const usedInTier = tierOfSection.filter((t) => t === tierIndex).length;
    const tiersLeft = blueprint.tierSplit.length - tierIndex - 1;
    if (
      tiersLeft > 0 &&
      usedInTier >= share &&
      remaining > tiersLeft
    ) {
      tierIndex += 1;
    }
    tierOfSection.push(tierIndex);
    remaining -= 1;
  }
  return tierOfSection;
}

/** Distributes the API sections around the venue and returns their geometry. */
export function layoutVenue(
  venueType: VenueType,
  sections: EventSection[],
  plan?: SeatingPlan,
): VenueLayout {
  if (venueType === "AUDITORIUM") {
    return layoutAuditoriumVenue(sections, plan);
  }

  const blueprint = VENUE_BLUEPRINTS[venueType] ?? VENUE_BLUEPRINTS.STADIUM;
  const sorted = [...sections].sort((a, b) => a.order - b.order);
  const tierOfSection = plan
    ? planSectionsByTier(plan, sorted.length)
    : assignTiers(sorted.length, blueprint);
  const radiusScale = plan?.radiusScale ?? 1;
  const countsByTier = new Map<number, number>();
  tierOfSection.forEach((tier) =>
    countsByTier.set(tier, (countsByTier.get(tier) ?? 0) + 1),
  );

  const indicesByTier = new Map<number, number>();
  const sectionGeometry = new Map<string, SectionArcGeometry>();

  sorted.forEach((section, index) => {
    const tier = tierOfSection[index];
    const tierIndex = indicesByTier.get(tier) ?? 0;
    indicesByTier.set(tier, tierIndex + 1);
    const tierCount = countsByTier.get(tier) ?? 1;
    const tierParams = blueprint.tiers[Math.min(tier, blueprint.tiers.length - 1)];
    const rows = plan ? plan.rowsByTier[Math.min(tier, plan.rowsByTier.length - 1)] : tierParams.rows;
    const seatsPerRow = plan
      ? plan.seatsPerRowByTier[Math.min(tier, plan.seatsPerRowByTier.length - 1)]
      : tierParams.seatsPerRow;
    const radiusX = tierParams.radiusX * radiusScale;
    const radiusZ = tierParams.radiusZ * radiusScale;

    const sweepOffset = (Math.PI * 2 - blueprint.sweep) / 2;
    const step = blueprint.sweep / tierCount;
    const gap = blueprint.aisleGap;
    const angleStart = sweepOffset + tierIndex * step + gap / 2;
    const angleEnd = sweepOffset + (tierIndex + 1) * step - gap / 2;
    const centerAngle = (angleStart + angleEnd) / 2;

    const midRadiusX = radiusX + (rows * tierParams.rowDepth) / 2;
    const midRadiusZ = radiusZ + (rows * tierParams.rowDepth) / 2;
    const labelPosition = {
      x: (midRadiusX + 1.2) * Math.sin(centerAngle),
      y: tierParams.baseY + rows * tierParams.rowRise + 1.4,
      z: (midRadiusZ + 1.2) * Math.cos(centerAngle),
    };

    sectionGeometry.set(section.id, {
      sectionId: section.id,
      tier,
      angleStart,
      angleEnd,
      centerAngle,
      radiusX,
      radiusZ,
      baseY: tierParams.baseY,
      rowRise: tierParams.rowRise,
      rowDepth: tierParams.rowDepth,
      rows,
      seatsPerRow,
      focusPoint: blueprint.focusPoint,
      labelPosition,
    });
  });

  return {
    venueType,
    sections: sectionGeometry,
    tierCount: new Set(tierOfSection).size,
  };
}

/**
 * Builds the auditorium's rows from section data. Rows keep a consistent
 * section width and use a shallow curve toward the stage instead of widening
 * into a fan. The upper row bank is added when there are more than three
 * sections.
 */
function layoutAuditoriumVenue(
  sections: EventSection[],
  plan?: SeatingPlan,
): VenueLayout {
  const sorted = [...sections].sort((a, b) => a.order - b.order);
  const sectionCount = sorted.length;
  const centerZ = -20.5;
  const focusPoint = { x: 0, y: 1.2, z: centerZ };
  const aisleWidth = 2;
  const hallInnerWidth = 40;
  const totalAisles = aisleWidth * Math.max(0, sectionCount - 1);
  const usableWidth = Math.max(sectionCount * 0.7, hallInnerWidth - totalAisles);
  const weights = sorted.map((section, index) =>
    /center/i.test(section.name) || (sectionCount === 3 && index === 1) ? 1.45 : 1,
  );
  const weightTotal = weights.reduce((total, weight) => total + weight, 0);
  let left = -usableWidth / 2;
  const rowCount = plan
    ? plan.rowsByTier.reduce((total, rows) => total + rows, 0)
    : sectionCount > 3
      ? 18
      : 16;
  const lowerRows = sectionCount > 3
    ? Math.max(1, Math.floor(rowCount / 2))
    : rowCount;
  const stageZ = centerZ;
  const sectionGeometries = new Map<string, SectionArcGeometry>();

  sorted.forEach((section, sectionIndex) => {
    const width = usableWidth * (weights[sectionIndex] / weightTotal);
    const right = left + width;
    const rows: AuditoriumRowLayout[] = Array.from({ length: rowCount }, (_, rowIndex) => {
      const upperTier = rowIndex >= lowerRows;
      const tier = upperTier ? 1 : 0;
      const tierRow = upperTier ? rowIndex - lowerRows : rowIndex;
      const sectionRows = plan?.rowsByTier[tier];
      const rowRadius = 10.5 + rowIndex * 0.9;
      const rowY = upperTier
        ? 5.7 + tierRow * 0.35
        : 1.4 + rowIndex * 0.35;
      const seatsPerRow = plan?.seatsPerRowByTier[tier]
        ?? Math.max(3, Math.floor(width / 0.72));
      return {
        rowIndex,
        radius: rowRadius,
        centerZ: stageZ + 10.5 + rowIndex * 0.9,
        stageCenterZ: stageZ,
        y: rowY,
        leftX: left,
        rightX: right,
        bow: 1.6,
        seatsPerRow: Math.max(1, seatsPerRow),
      };
    });
    const first = rows[0];
    const last = rows[rows.length - 1];
    const centerX = (left + right) / 2;
    const centerAngle = Math.atan2(centerX, first.centerZ - stageZ);
    const labelZ = last.centerZ + last.bow * Math.pow(centerX / Math.max(width / 2, 0.01), 2);
    const sectionGeometry: SectionArcGeometry = {
      sectionId: section.id,
      tier: 0,
      angleStart: Math.atan2(left, first.centerZ - stageZ),
      angleEnd: Math.atan2(right, first.centerZ - stageZ),
      centerAngle,
      radiusX: first.radius,
      radiusZ: first.radius,
      baseY: first.y,
      rowRise: 0.35,
      rowDepth: 0.9,
      rows: rowCount,
      seatsPerRow: Math.max(...rows.map((row) => row.seatsPerRow)),
      focusPoint,
      labelPosition: {
        x: centerX,
        y: last.y + 1.2,
        z: labelZ,
      },
      auditoriumRows: rows,
    };
    sectionGeometries.set(section.id, sectionGeometry);
    left = right + aisleWidth;
  });

  return { venueType: "AUDITORIUM", sections: sectionGeometries, tierCount: sectionCount > 3 ? 2 : 1 };
}

export interface SeatPlacement {
  x: number;
  y: number;
  z: number;
  /** Y rotation so the seat faces the venue focus point. */
  rotation: number;
  rowLabel: string;
  seatNumber: string;
  index: number;
}


/**
 * Deterministic seat placement for one section: rows radiate away from the
 * focus point and rise, seats are spread along the section arc.
 */
export function layoutSectionSeats(
  geometry: SectionArcGeometry,
): SeatPlacement[] {
  if (geometry.auditoriumRows) {
    const placements: SeatPlacement[] = [];
    geometry.auditoriumRows.forEach((row) => {
      for (let seat = 0; seat < row.seatsPerRow; seat += 1) {
        const t = (seat + 0.5) / row.seatsPerRow;
        const x = row.leftX + (row.rightX - row.leftX) * t;
        const centerX = (row.leftX + row.rightX) / 2;
        const halfWidth = Math.max((row.rightX - row.leftX) / 2, 0.01);
        const normalizedX = (x - centerX) / halfWidth;
        const z = row.centerZ + row.bow * normalizedX * normalizedX;
        placements.push({
          x,
          y: row.y,
          z,
          rotation: Math.atan2(x - geometry.focusPoint.x, z - geometry.focusPoint.z) + Math.PI,
          rowLabel: rowLabel(row.rowIndex),
          seatNumber: String(seat + 1),
          index: placements.length,
        });
      }
    });
    return placements;
  }

  const placements: SeatPlacement[] = [];
  const { rows, seatsPerRow } = geometry;
  for (let row = 0; row < rows; row += 1) {
    const radiusX = geometry.radiusX + row * geometry.rowDepth;
    const radiusZ = geometry.radiusZ + row * geometry.rowDepth;
    const y = geometry.baseY + row * geometry.rowRise;
    for (let seat = 0; seat < seatsPerRow; seat += 1) {
      const t = (seat + 0.5) / seatsPerRow;
      const angle = geometry.angleStart + (geometry.angleEnd - geometry.angleStart) * t;
      const x = radiusX * Math.sin(angle);
      const z = radiusZ * Math.cos(angle);
      const rotation = Math.atan2(x - geometry.focusPoint.x, z - geometry.focusPoint.z) + Math.PI;
      placements.push({
        x,
        y,
        z,
        rotation,
        rowLabel: rowLabel(row),
        seatNumber: String(seat + 1),
        index: row * seatsPerRow + seat,
      });
    }
  }
  return placements;
}

/** Comfortable camera framing for a section, used to build mock camera data. */
export function sectionCameraPlacement(
  geometry: SectionArcGeometry,
): { position: { x: number; y: number; z: number }; target: { x: number; y: number; z: number } } {
  if (geometry.auditoriumRows) {
    const lastRow = geometry.auditoriumRows[geometry.auditoriumRows.length - 1];
    const centerX = (lastRow.leftX + lastRow.rightX) / 2;
    return {
      position: { x: centerX, y: lastRow.y + 3.5, z: lastRow.centerZ + 5 },
      target: { x: geometry.focusPoint.x, y: geometry.focusPoint.y + 1.2, z: geometry.focusPoint.z },
    };
  }

  const backRowX = geometry.radiusX + geometry.rows * geometry.rowDepth;
  const backRowZ = geometry.radiusZ + geometry.rows * geometry.rowDepth;
  const a = geometry.centerAngle;
  const position = {
    x: (backRowX + 7) * Math.sin(a) * 1.02,
    y: geometry.baseY + geometry.rows * geometry.rowRise + 2.4,
    z: (backRowZ + 7) * Math.cos(a) * 1.02,
  };
  const focus = geometry.focusPoint;
  const midRowX = geometry.radiusX + (geometry.rows * geometry.rowDepth) / 2;
  const midRowZ = geometry.radiusZ + (geometry.rows * geometry.rowDepth) / 2;
  const target = {
    x: (midRowX * Math.sin(a) * 3 + focus.x) / 4,
    y: (geometry.baseY + focus.y) / 2,
    z: (midRowZ * Math.cos(a) * 3 + focus.z) / 4,
  };
  return { position, target };
}

/** Default tilted overview shot per venue type. */
export function overviewCamera(venueType: VenueType): {
  position: { x: number; y: number; z: number };
  target: { x: number; y: number; z: number };
} {
  switch (venueType) {
    case "AUDITORIUM":
      return { position: { x: 0, y: 14.5, z: 17 }, target: { x: 0, y: 4, z: -8.5 } };
    case "THEATRE":
      return { position: { x: 2, y: 9, z: 18 }, target: { x: 0, y: 2, z: -3 } };
    case "STADIUM":
    default:
      return { position: { x: 0, y: 34, z: 48 }, target: { x: 0, y: 2, z: 0 } };
  }
}

/** Minimum world-space distance between two seats in the same row. */
export function minSeatSpacing(placements: SeatPlacement[]): number {
  let min = Number.POSITIVE_INFINITY;
  for (let i = 1; i < placements.length; i += 1) {
    const a = placements[i - 1];
    const b = placements[i];
    if (a.rowLabel !== b.rowLabel) continue;
    const distance = Math.hypot(b.x - a.x, b.z - a.z);
    if (distance < min) min = distance;
  }
  return Number.isFinite(min) ? min : 0;
}

// ---------------------------------------------------------------------------
// Admin-driven seating plans
// ---------------------------------------------------------------------------

export interface SeatingPlan {
  /** Rows per section, indexed by tier. */
  rowsByTier: number[];
  /** Seats per row, indexed by tier. */
  seatsPerRowByTier: number[];
  /** Number of sections per tier (tierOfSection source of truth). */
  sectionsByTier: number[];
  /** Multiplier applied to blueprint radii so wide sections keep real spacing. */
  radiusScale: number;
  /** Capacity the layout actually produces (>= ~85% of the request). */
  actualTotalSeats: number;
}

const MAX_SECTIONS = 40;
const MAX_ROWS_PER_SECTION = 26;
const MAX_SEATS_PER_ROW = 24;
/** Real-world spacing between seat centres (seat block is 0.52 wide). */
const MIN_SEAT_SPACING = 0.74;

function clampInt(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

/** Tier assignment for a plan (must mirror layoutVenue's use of sectionsByTier). */
function planSectionsByTier(plan: SeatingPlan, sectionCount: number): number[] {
  const tierOfSection: number[] = [];
  plan.sectionsByTier.forEach((sectionsInTier, tier) => {
    for (let i = 0; i < sectionsInTier && tierOfSection.length < sectionCount; i += 1) {
      tierOfSection.push(tier);
    }
  });
  // Any overflow (sectionCount grew beyond the plan) goes to the last tier.
  while (tierOfSection.length < sectionCount) {
    tierOfSection.push(plan.sectionsByTier.length - 1);
  }
  return tierOfSection.slice(0, sectionCount);
}

/**
 * Turns admin input — venue type, number of sections, total seats — into a
 * concrete, physical seating plan: sections per tier, rows per section and
 * seats per row, with the bowl radius scaled so seat spacing stays realistic
 * (a seat keeps its real ~0.74 unit pitch no matter how big the venue is).
 */
export function deriveSeatingPlan(
  venueType: VenueType,
  sectionCount: number,
  totalSeats: number,
): SeatingPlan {
  const blueprint = VENUE_BLUEPRINTS[venueType] ?? VENUE_BLUEPRINTS.STADIUM;
  const sectionCountSafe = clampInt(sectionCount, 1, MAX_SECTIONS);
  const totalSeatsSafe = clampInt(
    totalSeats,
    sectionCountSafe * 2,
    sectionCountSafe * MAX_ROWS_PER_SECTION * MAX_SEATS_PER_ROW,
  );

  const tierOfSection = assignTiers(sectionCountSafe, blueprint);
  const sectionsByTier: number[] = [];
  tierOfSection.forEach((tier) => {
    while (sectionsByTier.length <= tier) sectionsByTier.push(0);
    sectionsByTier[tier] += 1;
  });

  const rowsByTier: number[] = [];
  const seatsPerRowByTier: number[] = [];
  blueprint.tiers.forEach((tierParams, tier) => {
    const sectionsInTier = sectionsByTier[tier] ?? 0;
    if (sectionsInTier === 0) {
      rowsByTier.push(tierParams.rows);
      seatsPerRowByTier.push(tierParams.seatsPerRow);
      return;
    }
    const tierSeats = (totalSeatsSafe * sectionsInTier) / sectionCountSafe;
    const seatsPerSection = tierSeats / sectionsInTier;
    let rows = clampInt(seatsPerSection / tierParams.seatsPerRow, 2, MAX_ROWS_PER_SECTION);
    let seatsPerRow = clampInt(
      Math.ceil(seatsPerSection / rows),
      4,
      MAX_SEATS_PER_ROW,
    );
    rows = clampInt(Math.ceil(seatsPerSection / seatsPerRow), 2, MAX_ROWS_PER_SECTION);
    rowsByTier.push(rows);
    seatsPerRowByTier.push(seatsPerRow);
  });

  // Scale the bowl so every seat keeps real spacing. The tightest arc is the
  // busiest tier: its arc length must fit seatsPerRow seats at MIN_SEAT_SPACING.
  let radiusScale = 1;
  blueprint.tiers.forEach((tierParams, tier) => {
    const sectionsInTier = sectionsByTier[tier] ?? 0;
    if (sectionsInTier === 0) return;
    const anglePerSection = blueprint.sweep / sectionsInTier - blueprint.aisleGap;
    const arcLength = tierParams.radiusX * anglePerSection;
    const required = (seatsPerRowByTier[tier] * MIN_SEAT_SPACING) / arcLength;
    radiusScale = Math.max(radiusScale, required);
  });
  radiusScale = Math.min(radiusScale, 2.6);

  const actualTotalSeats = sectionsByTier.reduce(
    (sum, sectionsInTier, tier) =>
      sectionsInTier === 0 ? sum : sum + sectionsInTier * rowsByTier[tier] * seatsPerRowByTier[tier],
    0,
  );

  return {
    rowsByTier,
    seatsPerRowByTier,
    sectionsByTier,
    radiusScale,
    actualTotalSeats,
  };
}

/**
 * Real-world section names, the way venues actually label them:
 * stadium 101/201 blocks, auditorium wings, theatre stalls/boxes/balcony.
 */
export function autoSectionNames(
  venueType: VenueType,
  sectionCount: number,
  sectionsByTier: number[] = [],
): string[] {
  const count = clampInt(sectionCount, 1, MAX_SECTIONS);
  const names: string[] = [];
  if (venueType === "STADIUM") {
    const lower = sectionsByTier[0] ?? count;
    for (let i = 0; i < count; i += 1) {
      const tier = i < lower ? 0 : 1;
      const indexInTier = tier === 0 ? i : i - lower;
      names.push(`Section ${100 * (tier + 1) + 1 + indexInTier}`);
    }
    return names;
  }
  if (venueType === "THEATRE") {
    const theatreNames = [
      "Stalls Left", "Stalls Centre", "Stalls Right", "Box Left", "Box Right",
      "Balcony Left", "Balcony Centre", "Balcony Right",
    ];
    for (let i = 0; i < count; i += 1) {
      names.push(
        i < theatreNames.length ? theatreNames[i] : `Box ${i - 3}`,
      );
    }
    return names;
  }
  if (venueType === "AUDITORIUM") {
    if (count === 1) return ["Main Hall"];
    if (count === 2) return ["Left Wing", "Right Wing"];
    if (count === 3) return ["Left Wing", "Centre", "Right Wing"];
    for (let i = 0; i < count; i += 1) {
      names.push(i < 3 ? ["Left Wing", "Centre", "Right Wing"][i] : `Rear ${i - 2}`);
    }
    return names;
  }
  for (let i = 0; i < count; i += 1) names.push(`Section ${i + 1}`);
  return names;
}

/**
 * Real row labels: A..Z then AA, AB… (bijective base-26, like real venues).
 * Row B always exists physically before row C, and seat B3 is always
 * row B, third seat from the aisle.
 */
export function rowLabel(rowIndex: number): string {
  let n = rowIndex + 1;
  let label = "";
  while (n > 0) {
    n -= 1;
    label = String.fromCharCode(65 + (n % 26)) + label;
    n = Math.floor(n / 26);
  }
  return label;
}
