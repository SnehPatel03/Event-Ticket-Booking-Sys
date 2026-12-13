import type { SeatStatus } from "../features/booking/types";

/** Seat + section colours shared by the 3D scene, the 2D fallback and the legend. */
export const SEAT_COLORS = {
  available: 0xffd23f,
  hovered: 0xffe47a,
  selected: 0xffb800,
  focused: 0xffe47a,
  heldByOther: 0x69645b,
  sold: 0x8c7770,
  myHold: 0xffb800,
} as const;

export const SECTION_COLORS = {
  idle: 0x766c5d,
  idleUpper: 0x918574,
  hover: 0xffe47a,
  selected: 0xffd23f,
  soldOut: 0x6b625b,
  unavailable: 0x514c45,
} as const;

export const SEAT_COLORS_CSS: Record<string, string> = {
  available: "#ffd23f",
  hovered: "#ffe47a",
  selected: "#ffb800",
  heldByOther: "#69645b",
  sold: "#8c7770",
  myHold: "#ffb800",
};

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
