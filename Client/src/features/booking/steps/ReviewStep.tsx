import { useEffect, useRef } from "react";

import { formatCurrency, formatDateTime } from "../../../lib/format";
import type { EventSummary } from "../../events/types";
import { useSelectedSeats } from "../useEventSeats";
import { useHold } from "../useHold";
import { HoldCountdown } from "../HoldCountdown";
import { useBookingWizardStore } from "../../../store/useBookingWizardStore";

export interface ReviewStepProps {
  event: EventSummary;
  onBack(): void;
  onContinue(): void;
}

/**
 * Review: posts the hold when entering this step (assigned seating only) and
 * shows the price breakdown. Prices shown are the server's seat prices; the
 * hold response is authoritative for availability.
 */
export function ReviewStep({ event, onBack, onContinue }: ReviewStepProps) {
  const assigned = event.seatingMode === "ASSIGNED";
  const quantity = useBookingWizardStore((s) => s.details.quantity);
  const selectedSeatIds = useBookingWizardStore((s) => s.selectedSeatIds);
  const hold = useBookingWizardStore((s) => s.hold);
  const { createHold } = useHold(event.id);
  const holdRequested = useRef(false);
  const seats = useSelectedSeats(event.id, selectedSeatIds);

  useEffect(() => {
    if (!assigned || holdRequested.current) return;
    holdRequested.current = true;
    createHold.mutate(selectedSeatIds);
  }, [assigned, createHold, selectedSeatIds]);

  const selectedSeats = seats.filter((s) => selectedSeatIds.includes(s.eventSeatId));
  const lineItems =
    assigned && selectedSeats.length > 0
      ? selectedSeats.map((seat) => ({
          label: `${seat.rowLabel}${seat.seatNumber} · ${formatCurrency(seat.price)}`,
          amount: seat.price,
        }))
      : Array.from({ length: quantity }, (_, i) => ({
          label: `Ticket ${i + 1} · ${formatCurrency(event.ticketPrice)}`,
          amount: event.ticketPrice,
        }));
  const total = lineItems.reduce((sum, item) => sum + item.amount, 0);

  if (assigned && createHold.isError) {
    const error = createHold.error as { status?: number; code?: string; message?: string };
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-rose-400/30 bg-rose-400/5 p-6 text-center">
        <h2 className="text-lg font-bold text-rose-200">We could not hold your seats</h2>
        <p className="mt-2 text-sm text-slate-300">{error.message ?? "Please try again."}</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-5 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-navy-950 hover:bg-amber-300"
        >
          Back to seat selection
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="rounded-2xl border border-white/10 bg-navy-900/60 p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-100">{event.name}</h2>
            <p className="mt-1 text-sm text-slate-400">
              {event.venueDetails.name}, {event.venueDetails.city} · {formatDateTime(event.dateTime)}
            </p>
          </div>
          {assigned && hold && <HoldCountdown expiresAt={hold.expiresAt} />}
        </div>

        <div className="mt-5 space-y-1.5 border-t border-white/10 pt-4">
          {lineItems.map((item, index) => (
            <div key={index} className="flex justify-between text-sm text-slate-300">
              <span>{item.label}</span>
              <span>{formatCurrency(item.amount)}</span>
            </div>
          ))}
          <div className="flex justify-between border-t border-white/10 pt-3 text-base font-bold text-slate-100">
            <span>Total</span>
            <span data-testid="review-total">{formatCurrency(total)}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:border-teal-300/50 hover:text-teal-300"
        >
          ← Back
        </button>
        <button
          type="button"
          onClick={onContinue}
          disabled={assigned && !hold}
          className="rounded-xl bg-amber-400 px-6 py-2.5 text-sm font-bold text-navy-950 shadow-soft-glow transition-all hover:bg-amber-300 disabled:opacity-50"
        >
          Continue to confirmation
        </button>
      </div>
    </div>
  );
}
