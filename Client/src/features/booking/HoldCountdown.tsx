import { useEffect, useState } from "react";

import { formatHoldClock } from "../../lib/format";
import { isHoldExpired, isHoldUrgent, remainingHoldMs } from "./holdClock";

export function HoldCountdown({
  expiresAt,
  serverOffsetMs,
  onExpire,
}: {
  expiresAt: string | null;
  serverOffsetMs: number;
  onExpire(): void;
}) {
  const [remainingMs, setRemainingMs] = useState<number | null>(null);

  useEffect(() => {
    if (!expiresAt) {
      setRemainingMs(null);
      return;
    }
    let expired = false;
    const tick = () => {
      const remaining = remainingHoldMs(expiresAt, Date.now(), serverOffsetMs);
      setRemainingMs(remaining);
      if (!expired && remaining <= 0) {
        expired = true;
        onExpire();
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt, onExpire, serverOffsetMs]);

  if (remainingMs === null || isHoldExpired(remainingMs)) return null;

  return (
    <div
      aria-live="polite"
      className={`rounded-xl border px-4 py-3 font-mono text-lg font-bold ${
        isHoldUrgent(remainingMs)
          ? "animate-pulse border-amber-300/50 bg-amber-400/10 text-amber-200"
          : "border-white/10 bg-navy-900 text-teal-100"
      }`}
    >
      Hold expires in {formatHoldClock(remainingMs)}
    </div>
  );
}
