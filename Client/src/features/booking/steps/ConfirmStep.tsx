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
      <div className="rounded-2xl border border-white/10 bg-navy-900/60 p-6">
        <h2 className="text-lg font-bold text-slate-100">Confirm your booking</h2>
        <p className="mt-1 text-sm text-slate-400">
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
          <div className="flex justify-between border-t border-white/10 pt-3 text-base font-bold text-slate-100">
            <dt>Total to pay</dt>
            <dd>{formatCurrency(total)}</dd>
          </div>
        </dl>

        {lastErrorMessage && (
          <p role="alert" className="mt-4 rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-sm text-rose-200">
            {lastErrorMessage}
          </p>
        )}

        <button
          type="button"
          onClick={confirm}
          disabled={submitting}
          data-testid="confirm-booking"
          className="mt-6 w-full rounded-xl bg-amber-400 px-6 py-3.5 text-sm font-bold text-navy-950 shadow-soft-glow transition-all hover:bg-amber-300 active:scale-[0.99] disabled:cursor-wait disabled:opacity-60"
        >
          {submitting ? "Confirming…" : `Pay ${formatCurrency(total)} & confirm`}
        </button>
        <p className="mt-3 text-center text-[11px] text-slate-500">
          Demo checkout — no real payment is processed.
        </p>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-slate-400">{label}</dt>
      <dd className="text-right font-medium text-slate-200">{value}</dd>
    </div>
  );
}
