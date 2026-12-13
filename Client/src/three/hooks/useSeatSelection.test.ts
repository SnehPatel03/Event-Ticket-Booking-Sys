import { describe, expect, it } from "vitest";

import type { ApiSeat } from "../../api/client";
import { MAX_TICKETS_PER_BOOKING } from "../../lib/constants";
import { clearExpiredHolds, useSeatSelection } from "./useSeatSelection";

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

describe("useSeatSelection", () => {
  it("adds available seats, toggles them off, and rejects unavailable seats", () => {
    const added = useSeatSelection([], seat("1"), 2);
    expect(added.ok && added.seats).toHaveLength(1);
    const removed = useSeatSelection(added.ok ? added.seats : [], seat("1"), 2);
    expect(removed.ok && removed.seats).toHaveLength(0);
    expect(useSeatSelection([], seat("sold", "SOLD"), 2)).toMatchObject({
      ok: false,
      reason: "UNAVAILABLE",
    });
  });

  it("never exceeds the booking quantity or MAX_TICKETS_PER_BOOKING", () => {
    const full = [seat("1"), seat("2")];
    expect(useSeatSelection(full, seat("3"), 2)).toMatchObject({ ok: false, reason: "LIMIT_REACHED" });
    const six = Array.from({ length: MAX_TICKETS_PER_BOOKING }, (_, index) => seat(String(index)));
    expect(useSeatSelection(six, seat("extra"), 99)).toMatchObject({
      ok: false,
      reason: "LIMIT_REACHED",
    });
  });

  it("clears seats whose hold has expired using the server clock offset", () => {
    const held = { ...seat("1"), holdExpiresAt: "2030-01-01T10:00:00.000Z" };
    expect(clearExpiredHolds([held], Date.parse("2030-01-01T10:00:01.000Z"), 0)).toEqual([]);
    expect(clearExpiredHolds([held], Date.parse("2030-01-01T09:59:00.000Z"), 0)).toHaveLength(1);
  });
});
