import type { SeatStatus } from "../features/booking/types";

/** Seat + section colours shared by the 3D scene, the 2D fallback and the legend. */
export const SEAT_COLORS = {
  available: 0x14b8a6,
  hovered: 0x5eead4,
  selected: 0xf59e0b,
  focused: 0xfcd34d,
  heldByOther: 0x3f5a7d,
  sold: 0x5c3540,
  myHold: 0xfbbf24,
} as const;

export const SECTION_COLORS = {
  idle: 0x115e59,
  idleUpper: 0x0f766e,
  hover: 0x2dd4bf,
  selected: 0xf59e0b,
  soldOut: 0x37414f,
  unavailable: 0x1e293b,
} as const;

export const SEAT_COLORS_CSS: Record<string, string> = {
  available: "#14b8a6",
  hovered: "#5eead4",
  selected: "#f59e0b",
  heldByOther: "#3f5a7d",
  sold: "#5c3540",
  myHold: "#fbbf24",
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
