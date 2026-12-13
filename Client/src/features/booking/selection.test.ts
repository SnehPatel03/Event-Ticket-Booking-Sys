import { describe, expect, it } from "vitest";

import type { ApiSeat } from "../../api/client";
import { toggleSeatSelection } from "./selection";

const seat = (id: string, status: ApiSeat["status"] = "AVAILABLE"): ApiSeat => ({
  eventSeatId: id,
  sectionId: "section-1",
  sectionName: "Floor",
  rowLabel: "A",
  seatNumber: id,
  posX: 0,
  posY: 0,
  posZ: 0,
  rotation: 0,
  status,
  price: 100,
  heldByMe: false,
  holdExpiresAt: null,
});

describe("toggleSeatSelection", () => {
  it("adds available seats and toggles selected seats off", () => {
    const added = toggleSeatSelection([], seat("1"), 2);
    expect(added.ok && added.seats).toHaveLength(1);
    const removed = toggleSeatSelection(added.ok ? added.seats : [], seat("1"), 2);
    expect(removed.ok && removed.seats).toHaveLength(0);
  });

  it("rejects unavailable seats and selections above the booking quantity", () => {
    expect(toggleSeatSelection([], seat("sold", "SOLD"), 2)).toMatchObject({ ok: false, reason: "UNAVAILABLE" });
    const full = [seat("1"), seat("2")];
    expect(toggleSeatSelection(full, seat("3"), 2)).toMatchObject({ ok: false, reason: "LIMIT_REACHED" });
  });
});
