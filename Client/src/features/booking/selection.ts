import { MAX_TICKETS_PER_BOOKING } from "../../lib/constants";
import type { ApiSeat } from "../../api/client";

export type SeatSelectionResult =
  | { ok: true; seats: ApiSeat[] }
  | { ok: false; seats: ApiSeat[]; reason: "UNAVAILABLE" | "LIMIT_REACHED" };

export function toggleSeatSelection(
  selectedSeats: ApiSeat[],
  seat: ApiSeat,
  quantity: number,
): SeatSelectionResult {
  const existing = selectedSeats.some((item) => item.eventSeatId === seat.eventSeatId);
  if (existing) {
    return { ok: true, seats: selectedSeats.filter((item) => item.eventSeatId !== seat.eventSeatId) };
  }
  if (seat.status !== "AVAILABLE") {
    return { ok: false, seats: selectedSeats, reason: "UNAVAILABLE" };
  }
  if (selectedSeats.length >= Math.min(MAX_TICKETS_PER_BOOKING, quantity)) {
    return { ok: false, seats: selectedSeats, reason: "LIMIT_REACHED" };
  }
  return { ok: true, seats: [...selectedSeats, seat] };
}
