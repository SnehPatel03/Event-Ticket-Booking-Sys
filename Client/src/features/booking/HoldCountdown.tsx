import { formatCountdown } from "../../lib/format";
import { useCountdown } from "./useCountdown";

export interface HoldCountdownProps {
  expiresAt: string | null | undefined;
}

/**
 * mm:ss countdown from the server's expiresAt (corrected by the server clock
 * offset). Turns amber and pulses in the final minute; aria-live announces
 * only at meaningful thresholds so screen readers are not spammed. Expiry
 * side-effects live in useHoldExpiry, not here.
 */
export function HoldCountdown({ expiresAt }: HoldCountdownProps) {
  const { remainingMs, urgent } = useCountdown(expiresAt);

  if (!expiresAt) return null;

  const minutesLeft = Math.max(0, Math.floor(remainingMs / 60_000));
  const announcement =
    remainingMs <= 0
      ? "Your seat hold has expired."
      : urgent
        ? "Less than one minute left on your seat hold."
        : `${minutesLeft} minute${minutesLeft === 1 ? "" : "s"} left on your seat hold.`;

  return (
    <div className="flex items-center gap-2" data-testid="hold-countdown">
      <span aria-hidden className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
        Hold
      </span>
      <span
        aria-hidden
        data-urgent={urgent || undefined}
        className={[
          "rounded-md px-2 py-0.5 font-mono text-sm font-semibold tabular-nums",
          urgent
            ? "animate-pulse bg-amber-400/20 text-amber-300"
            : "bg-teal-400/10 text-teal-300",
        ].join(" ")}
      >
        {formatCountdown(remainingMs)}
      </span>
      <span aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </div>
  );
}
