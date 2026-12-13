import { useCallback, useMemo, useState } from "react";

import { MAX_TICKETS_PER_BOOKING } from "../../lib/constants";
import type { Seat } from "../../features/booking/types";

/**
 * Pure seat-selection rules, shared by the 3D picker and the Fallback2D map.
 * The cap is min(MAX_TICKETS_PER_BOOKING, requested quantity) and is enforced
 * here, in the stepper and on the backend (which is the final authority).
 */

export type SeatToggleResult =
  | { ok: true; selectedIds: string[] }
  | { ok: false; reason: "CAP_REACHED" | "UNAVAILABLE" };

export interface SeatSelectionApi {
  selectedIds: string[];
  isSelected(eventSeatId: string): boolean;
  canSelectMore: boolean;
  remaining: number;
  toggle(seat: Seat): SeatToggleResult;
  remove(eventSeatId: string): void;
  clear(): void;
  /** Restore a persisted selection (e.g. wizard state after a refresh). */
  restore(selectedIds: string[]): void;
}

export function selectionCap(quantity: number): number {
  return Math.max(1, Math.min(MAX_TICKETS_PER_BOOKING, quantity));
}

export function toggleSeat(
  seat: Seat,
  selectedIds: string[],
  cap: number,
): SeatToggleResult {
  if (selectedIds.includes(seat.eventSeatId)) {
    return { ok: true, selectedIds: selectedIds.filter((id) => id !== seat.eventSeatId) };
  }
  if (seat.status !== "AVAILABLE") {
    return { ok: false, reason: "UNAVAILABLE" };
  }
  if (selectedIds.length >= cap) {
    return { ok: false, reason: "CAP_REACHED" };
  }
  return { ok: true, selectedIds: [...selectedIds, seat.eventSeatId] };
}

export function useSeatSelection(options: {
  seats: Seat[];
  quantity: number;
  initialIds?: string[];
  onChange?(selectedIds: string[]): void;
}): SeatSelectionApi {
  const { seats, quantity, initialIds = [], onChange } = options;
  const [selectedIds, setSelectedIds] = useState<string[]>(initialIds);
  const cap = selectionCap(quantity);

  const commit = useCallback(
    (next: string[]) => {
      setSelectedIds(next);
      onChange?.(next);
    },
    [onChange],
  );

  const toggle = useCallback(
    (seat: Seat): SeatToggleResult => {
      const result = toggleSeat(seat, selectedIds, cap);
      if (result.ok) commit(result.selectedIds);
      return result;
    },
    [selectedIds, cap, commit],
  );

  return useMemo(
    () => ({
      selectedIds,
      isSelected: (id: string) => selectedIds.includes(id),
      canSelectMore: selectedIds.length < cap,
      remaining: Math.max(0, cap - selectedIds.length),
      toggle,
      remove: (id: string) => commit(selectedIds.filter((s) => s !== id)),
      clear: () => commit([]),
      restore: (ids: string[]) => setSelectedIds(ids),
    }),
    [selectedIds, cap, toggle, commit],
  );
}

export type SeatDirection = "left" | "right" | "up" | "down";

/** Keyboard navigation across the section's row/seat grid. */
export function navigateSeats(
  seats: Seat[],
  currentId: string | null,
  direction: SeatDirection,
): string | null {
  if (seats.length === 0) return null;
  const sorted = [...seats].sort((a, b) => {
    if (a.rowLabel !== b.rowLabel) return a.rowLabel.localeCompare(b.rowLabel);
    return Number(a.seatNumber) - Number(b.seatNumber);
  });
  if (!currentId) return sorted[0].eventSeatId;
  const index = sorted.findIndex((s) => s.eventSeatId === currentId);
  if (index === -1) return sorted[0].eventSeatId;
  const current = sorted[index];
  const row = current.rowLabel;
  const rowIndex = sorted.findIndex((s) => s.rowLabel === row);
  const seatNum = Number(current.seatNumber);

  if (direction === "left" || direction === "right") {
    const delta = direction === "left" ? -1 : 1;
    for (let i = index + delta; i >= 0 && i < sorted.length; i += delta) {
      if (sorted[i].rowLabel === row) return sorted[i].eventSeatId;
    }
    return currentId;
  }

  const inRow = sorted.filter((s) => s.rowLabel === row);
  const targetSeat = Math.min(seatNum, inRow.length);
  if (direction === "down") {
    const prevRow = sorted.slice(0, rowIndex).reverse().find((s) => s.rowLabel !== row);
    if (!prevRow) return currentId;
    const rowSeats = sorted.filter((s) => s.rowLabel === prevRow.rowLabel);
    return rowSeats[Math.min(targetSeat - 1, rowSeats.length - 1)].eventSeatId;
  }
  const nextRow = sorted.slice(rowIndex + 1).find((s) => s.rowLabel !== row);
  if (!nextRow) return currentId;
  const rowSeats = sorted.filter((s) => s.rowLabel === nextRow.rowLabel);
  return rowSeats[Math.min(targetSeat - 1, rowSeats.length - 1)].eventSeatId;
}
