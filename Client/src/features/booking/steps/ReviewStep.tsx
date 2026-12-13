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
      <div className="mx-auto max-w-xl rounded-brutal border border-danger/40 bg-rose-400/5 p-6 text-center">
        <h2 className="text-lg font-bold text-danger">We could not hold your seats</h2>
        <p className="mt-2 text-sm text-ink/75">{error.message ?? "Please try again."}</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-5 rounded-brutal bg-primary px-5 py-2.5 text-sm font-bold text-ink hover:bg-primary"
        >
          Back to seat selection
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="rounded-brutal border border-ink/25 bg-surface/60 p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-ink">{event.name}</h2>
            <p className="mt-1 text-sm text-ink/70">
              {event.venueDetails.name}, {event.venueDetails.city} · {formatDateTime(event.dateTime)}
            </p>
          </div>
          {assigned && hold && <HoldCountdown expiresAt={hold.expiresAt} />}
        </div>

        <div className="mt-5 space-y-1.5 border-t border-ink/25 pt-4">
          {lineItems.map((item, index) => (
            <div key={index} className="flex justify-between text-sm text-ink/75">
              <span>{item.label}</span>
              <span>{formatCurrency(item.amount)}</span>
            </div>
          ))}
          <div className="flex justify-between border-t border-ink/25 pt-3 text-base font-bold text-ink">
            <span>Total</span>
            <span data-testid="review-total">{formatCurrency(total)}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="rounded-brutal border border-ink/25 bg-surface px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-ink hover:text-ink/80"
        >
          ← Back
        </button>
        <button
          type="button"
          onClick={onContinue}
          disabled={assigned && !hold}
          className="rounded-brutal bg-primary px-6 py-2.5 text-sm font-bold text-ink shadow-brutal transition-all hover:bg-primary disabled:opacity-50"
        >
          Continue to confirmation
        </button>
      </div>
    </div>
  );
}
