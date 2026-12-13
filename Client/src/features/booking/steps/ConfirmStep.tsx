import { formatCurrency, formatDateTime } from "../../../lib/format";
import { apiClient } from "../../../api/client";
import type { EventSummary } from "../../events/types";
import { useSelectedSeats } from "../useEventSeats";
import { useBookingWizardStore } from "../../../store/useBookingWizardStore";

export interface ConfirmStepProps {
  event: EventSummary;
  onBooked(bookingId: string): void;
  onConflict(message: string): void;
}

/**
 * Final confirmation: POST /book with { eventSeatIds } or { tickets }.
 * Double submits are blocked via the wizard store's submitting flag.
 */
export function ConfirmStep({ event, onBooked, onConflict }: ConfirmStepProps) {
  const details = useBookingWizardStore((s) => s.details);
  const selectedSeatIds = useBookingWizardStore((s) => s.selectedSeatIds);
  const seats = useSelectedSeats(event.id, selectedSeatIds);
  const submitting = useBookingWizardStore((s) => s.submitting);
  const setSubmitting = useBookingWizardStore((s) => s.setSubmitting);
  const fail = useBookingWizardStore((s) => s.fail);
  const clearError = useBookingWizardStore((s) => s.clearError);
  const lastErrorMessage = useBookingWizardStore((s) => s.lastErrorMessage);

  const assigned = event.seatingMode === "ASSIGNED";
  const selectedSeats = seats;
  const total = assigned
    ? selectedSeats.reduce((sum, seat) => sum + seat.price, 0)
    : details.quantity * event.ticketPrice;

  const confirm = async () => {
    if (submitting) return;
    setSubmitting(true);
    clearError();
    try {
      const booking = await apiClient.bookings.create(
        event.id,
        assigned ? { eventSeatIds: selectedSeatIds } : { tickets: details.quantity },
      );
      onBooked(booking.id);
    } catch (error) {
      const apiError = error as { status?: number; code?: string; message?: string; details?: { eventSeatIds?: string[] } };
      if (apiError.status === 409) {
        const lostIds = apiError.details?.eventSeatIds ?? [];
        const lostLabels = selectedSeats
          .filter((seat) => lostIds.includes(seat.eventSeatId))
          .map((seat) => `Row ${seat.rowLabel} · Seat ${seat.seatNumber}`)
          .join(", ");
        onConflict(lostLabels ? `Just taken: ${lostLabels}.` : apiError.message ?? "Some seats were taken.");
      } else if (apiError.status === 422) {
        fail(apiError.code ?? "BUSINESS_RULE", apiError.message ?? "This booking is not allowed right now.");
      } else {
        fail(apiError.code ?? "ERROR", apiError.message ?? "Something went wrong. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="rounded-brutal border border-ink/25 bg-surface/60 p-6">
        <h2 className="text-lg font-bold text-ink">Confirm your booking</h2>
        <p className="mt-1 text-sm text-ink/70">
          {event.name} · {formatDateTime(event.dateTime)}
        </p>

        <dl className="mt-5 space-y-2 text-sm">
          <Row label="Name" value={details.name} />
          <Row label="Email" value={details.email} />
          <Row label="Phone" value={details.phone} />
          <Row
            label={assigned ? "Seats" : "Tickets"}
            value={
              assigned
                ? selectedSeats
                    .map((s) => `${s.rowLabel}${s.seatNumber}`)
                    .join(", ")
                : String(details.quantity)
            }
          />
          <div className="flex justify-between border-t border-ink/25 pt-3 text-base font-bold text-ink">
            <dt>Total to pay</dt>
            <dd>{formatCurrency(total)}</dd>
          </div>
        </dl>

        {lastErrorMessage && (
          <p role="alert" className="mt-4 rounded-brutal border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
            {lastErrorMessage}
          </p>
        )}

        <button
          type="button"
          onClick={confirm}
          disabled={submitting}
          data-testid="confirm-booking"
          className="mt-6 w-full rounded-brutal bg-primary px-6 py-3.5 text-sm font-bold text-ink shadow-brutal transition-all hover:bg-primary active:scale-[0.99] disabled:cursor-wait disabled:opacity-60"
        >
          {submitting ? "Confirming…" : `Pay ${formatCurrency(total)} & confirm`}
        </button>
        <p className="mt-3 text-center text-[11px] text-ink/60">
          Demo checkout — no real payment is processed.
        </p>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-ink/70">{label}</dt>
      <dd className="text-right font-medium text-ink">{value}</dd>
    </div>
  );
}
