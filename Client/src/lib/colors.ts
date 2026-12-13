import type { SeatStatus } from "../features/booking/types";

/** Shared seat and section colors for the 3D scene, fallback map, legend and tooltips. */
export const SEAT_COLORS = {
  available: 0x7ce7b2,
  hovered: 0xa2f3cc,
  selected: 0xffd23f,
  focused: 0xa2f3cc,
  heldByOther: 0xff8fa3,
  sold: 0x171717,
  myHold: 0xffd23f,
} as const;

/** Four overview price tiers. Seat status colors are deliberately separate. */
export const SECTION_PRICE_TIER_COLORS = {
  tier1: 0x79d8e8,
  tier2: 0x91dda7,
  tier3: 0xffd23f,
  tier4: 0xff9b5e,
} as const;

export const SECTION_COLORS = {
  idle: SECTION_PRICE_TIER_COLORS.tier2,
  idleUpper: SECTION_PRICE_TIER_COLORS.tier1,
  hover: 0xffe47a,
  selected: 0xffd23f,
  soldOut: 0x171717,
  unavailable: 0x171717,
} as const;

export const SEAT_COLORS_CSS: Record<string, string> = {
  available: "#7ce7b2",
  hovered: "#a2f3cc",
  selected: "#ffd23f",
  heldByOther: "#ff8fa3",
  sold: "#171717",
  myHold: "#ffd23f",
};

export const SECTION_PRICE_TIER_COLORS_CSS: Record<keyof typeof SECTION_PRICE_TIER_COLORS, string> = {
  tier1: "#79d8e8",
  tier2: "#91dda7",
  tier3: "#ffd23f",
  tier4: "#ff9b5e",
};

export type SectionPriceTier = keyof typeof SECTION_PRICE_TIER_COLORS;

/** Consistent price-rank color for every section in a venue view. */
export function sectionPriceTierKey(
  section: { id: string; priceFrom: number },
  sections: Array<{ id: string; priceFrom: number }>,
): SectionPriceTier {
  const prices = [...new Set(sections.map((entry) => entry.priceFrom))].sort((a, b) => a - b);
  const priceIndex = Math.max(0, prices.indexOf(section.priceFrom));
  const tier = Math.min(4, Math.floor((priceIndex / Math.max(1, prices.length)) * 4) + 1);
  return `tier${tier}` as SectionPriceTier;
}

export function sectionPriceTierColor(
  section: { id: string; priceFrom: number },
  sections: Array<{ id: string; priceFrom: number }>,
): number {
  return SECTION_PRICE_TIER_COLORS[sectionPriceTierKey(section, sections)];
}

export function seatColorKey(
  seat: { status: SeatStatus; heldByMe: boolean },
  options: { selected?: boolean; hovered?: boolean; focused?: boolean } = {},
): keyof typeof SEAT_COLORS {
  if (seat.status === "SOLD") return "sold";
  if (seat.status === "HELD") return seat.heldByMe ? "myHold" : "heldByOther";
  if (options.selected) return "selected";
  if (options.focused || options.hovered) return "focused";
  return "available";
}
