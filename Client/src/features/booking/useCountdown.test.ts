import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { computeRemainingMs, formatCountdown } from "../../lib/format";
import { useCountdown } from "./useCountdown";
import { renderHook, act } from "@testing-library/react";

describe("computeRemainingMs", () => {
  it("uses the server clock offset, not the local timer", () => {
    const now = Date.now();
    const expiresAt = new Date(now + 60_000).toISOString();
    // Server is 10 seconds ahead of the client.
    expect(computeRemainingMs(expiresAt, 10_000, now)).toBe(50_000);
    // Server is 10 seconds behind the client.
    expect(computeRemainingMs(expiresAt, -10_000, now)).toBe(70_000);
  });

  it("can go negative (already expired)", () => {
    const expiresAt = new Date(Date.now() - 5_000).toISOString();
    expect(computeRemainingMs(expiresAt, 0)).toBeLessThanOrEqual(-5_000);
  });
});

describe("formatCountdown", () => {
  it("formats mm:ss and clamps at zero", () => {
    expect(formatCountdown(65_000)).toBe("01:05");
    expect(formatCountdown(59_500)).toBe("01:00");
    expect(formatCountdown(0)).toBe("00:00");
    expect(formatCountdown(-9_000)).toBe("00:00");
  });
});

describe("useCountdown (fake timers)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("counts down towards zero and flags urgency under a minute", () => {
    const expiresAt = new Date(Date.now() + 2 * 60_000).toISOString();
    const { result } = renderHook(() => useCountdown(expiresAt));

    expect(result.current.expired).toBe(false);
    expect(result.current.urgent).toBe(false);
    expect(Math.round(result.current.remainingMs / 60_000)).toBe(2);

    // Advance 61 seconds.
    act(() => {
      vi.advanceTimersByTime(61_000);
    });
    expect(result.current.urgent).toBe(true);
    expect(Math.round(result.current.remainingMs / 1000)).toBe(59);

    // Advance past expiry.
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(result.current.expired).toBe(true);
    expect(result.current.remainingMs).toBeLessThanOrEqual(0);
  });

  it("is inert without an expiry", () => {
    const { result } = renderHook(() => useCountdown(null));
    expect(result.current).toEqual({ remainingMs: 0, expired: false, urgent: false });
  });
});
