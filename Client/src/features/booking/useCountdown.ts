import { useEffect, useState } from "react";

import { apiClient } from "../../api/client";
import { computeRemainingMs } from "../../lib/format";
import type { Hold } from "./types";

export interface UseCountdownResult {
  remainingMs: number;
  expired: boolean;
  /** True in the final minute (drives the amber pulse). */
  urgent: boolean;
}

/**
 * Countdown driven by the server's expiresAt plus the measured server clock
 * offset — never by a timer started when the user clicks.
 */
export function useCountdown(expiresAt: string | null | undefined): UseCountdownResult {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!expiresAt) return;
    const interval = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(interval);
  }, [expiresAt]);

  if (!expiresAt) {
    return { remainingMs: 0, expired: false, urgent: false };
  }
  const remainingMs = computeRemainingMs(expiresAt, apiClient.clock.getOffsetMs(), now);
  return {
    remainingMs,
    expired: remainingMs <= 0,
    urgent: remainingMs > 0 && remainingMs <= 60_000,
  };
}
