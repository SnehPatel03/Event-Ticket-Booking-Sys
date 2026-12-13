import { describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";

import {
  navigateSeats,
  selectionCap,
  toggleSeat,
  useSeatSelection,
} from "./useSeatSelection";
import { MAX_TICKETS_PER_BOOKING } from "../../lib/constants";
import type { Seat } from "../../features/booking/types";

function makeSeat(overrides: Partial<Seat> & { eventSeatId: string }): Seat {
  return {
    rowLabel: "A",
    seatNumber: "1",
    posX: 0,
    posY: 0,
    posZ: 0,
    rotation: 0,
    status: "AVAILABLE",
    price: 2000,
    heldByMe: false,
    viewMetadata: { eyeHeight: 1.15, lookAt: { x: 0, y: 1, z: 0 } },
    ...overrides,
  };
}

const seats: Seat[] = [
  makeSeat({ eventSeatId: "s-a1", rowLabel: "A", seatNumber: "1" }),
  makeSeat({ eventSeatId: "s-a2", rowLabel: "A", seatNumber: "2" }),
  makeSeat({ eventSeatId: "s-a3", rowLabel: "A", seatNumber: "3" }),
  makeSeat({ eventSeatId: "s-b1", rowLabel: "B", seatNumber: "1" }),
  makeSeat({ eventSeatId: "s-b2", rowLabel: "B", seatNumber: "2", status: "HELD" }),
  makeSeat({ eventSeatId: "s-c1", rowLabel: "C", seatNumber: "1", status: "SOLD" }),
];

describe("selectionCap", () => {
  it("never exceeds MAX_TICKETS_PER_BOOKING", () => {
    expect(selectionCap(99)).toBe(MAX_TICKETS_PER_BOOKING);
    expect(selectionCap(3)).toBe(3);
    expect(selectionCap(0)).toBe(1);
  });
});

describe("toggleSeat (pure rules)", () => {
  it("adds an available seat", () => {
    const result = toggleSeat(seats[0], [], 6);
    expect(result).toEqual({ ok: true, selectedIds: ["s-a1"] });
  });

  it("removes an already selected seat", () => {
    const result = toggleSeat(seats[0], ["s-a1"], 6);
    expect(result).toEqual({ ok: true, selectedIds: [] });
  });

  it("rejects held and sold seats", () => {
    expect(toggleSeat(seats[4], [], 6)).toEqual({ ok: false, reason: "UNAVAILABLE" });
    expect(toggleSeat(seats[5], [], 6)).toEqual({ ok: false, reason: "UNAVAILABLE" });
  });

  it("rejects beyond the cap", () => {
    const selected = ["s-a1", "s-a2"];
    expect(toggleSeat(seats[3], selected, 2)).toEqual({ ok: false, reason: "CAP_REACHED" });
    // cap of 6 allows a sixth seat
    expect(toggleSeat(seats[3], ["s-a1", "s-a2", "s-a3", "s-b1", "s-b2"], 6).ok).toBe(true);
  });
});

describe("useSeatSelection", () => {
  function renderSelection(quantity: number, onChange?: (ids: string[]) => void) {
    return renderHook(
      (props: { quantity: number; onChange?: (ids: string[]) => void }) =>
        useSeatSelection({ seats, quantity: props.quantity, onChange: props.onChange }),
      { initialProps: { quantity, onChange } },
    );
  }

  it("toggles seats and reports cap exhaustion", () => {
    const { result } = renderSelection(2);
    act(() => {
      expect(result.current.toggle(seats[0]).ok).toBe(true);
    });
    act(() => {
      expect(result.current.toggle(seats[1]).ok).toBe(true);
    });
    expect(result.current.selectedIds).toEqual(["s-a1", "s-a2"]);
    expect(result.current.canSelectMore).toBe(false);
    act(() => {
      const blocked = result.current.toggle(seats[3]);
      expect(blocked).toEqual({ ok: false, reason: "CAP_REACHED" });
    });
    expect(result.current.selectedIds).toEqual(["s-a1", "s-a2"]);
  });

  it("notifies the owner on every change", () => {
    const onChange = vi.fn();
    const { result } = renderSelection(6, onChange);
    act(() => result.current.toggle(seats[0]));
    expect(onChange).toHaveBeenCalledWith(["s-a1"]);
    act(() => result.current.remove("s-a1"));
    expect(onChange).toHaveBeenCalledWith([]);
  });

  it("clears the selection (used when a hold expires)", () => {
    const { result } = renderSelection(6);
    act(() => result.current.toggle(seats[0]));
    act(() => result.current.clear());
    expect(result.current.selectedIds).toEqual([]);
  });

  it("restores a persisted selection without capping errors", () => {
    const { result } = renderSelection(2);
    act(() => result.current.restore(["s-a1", "s-a3"]));
    expect(result.current.selectedIds).toEqual(["s-a1", "s-a3"]);
    expect(result.current.remaining).toBe(0);
  });
});

describe("navigateSeats", () => {
  it("moves left/right within a row", () => {
    expect(navigateSeats(seats, "s-a2", "left")).toBe("s-a1");
    expect(navigateSeats(seats, "s-a2", "right")).toBe("s-a3");
  });

  it("moves up/down between rows keeping the seat column", () => {
    expect(navigateSeats(seats, "s-a2", "up")).toBe("s-b2");
    expect(navigateSeats(seats, "s-b1", "down")).toBe("s-a1");
  });

  it("clamps at the edges instead of leaving the grid", () => {
    expect(navigateSeats(seats, "s-a1", "left")).toBe("s-a1");
    expect(navigateSeats(seats, "s-c1", "up")).toBe("s-c1");
  });

  it("starts at the first seat when nothing is focused", () => {
    expect(navigateSeats(seats, null, "right")).toBe("s-a1");
  });
});
