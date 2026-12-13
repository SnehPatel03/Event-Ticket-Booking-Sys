import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { isHoldExpired, isHoldUrgent, remainingHoldMs } from "./holdClock";

describe("hold countdown", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2030-01-01T10:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("uses expiresAt plus the server clock offset instead of click time", () => {
    const remaining = remainingHoldMs("2030-01-01T10:05:00.000Z", Date.now(), 2_000);
    expect(remaining).toBe(5 * 60_000 - 2_000);
  });

  it("turns urgent at one minute and expired at zero", () => {
    expect(isHoldUrgent(60_000)).toBe(true);
    expect(isHoldUrgent(60_001)).toBe(false);
    expect(isHoldExpired(0)).toBe(true);
  });
});
