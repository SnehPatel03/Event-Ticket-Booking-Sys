import { MAX_TICKETS_PER_BOOKING } from "../../lib/constants";
import { formatCurrency } from "../../lib/format";
import type { EventSummary } from "../events/types";
import type { Seat } from "./types";

export interface SelectionBarProps {
  event: EventSummary;
  sectionName: string | null;
  selectedSeats: Seat[];
  /** Required count for ASSIGNED events (from step 1). */
  requiredQuantity: number | null;
  onRemoveSeat(eventSeatId: string): void;
  onContinue(): void;
}

/**
 * Bottom bar: big section number, Row · Seat summary, removable seat chips,
 * a total *preview* (the hold response is authoritative) and the amber CTA.
 */
export function SelectionBar({
  event,
  sectionName,
  selectedSeats,
  requiredQuantity,
  onRemoveSeat,
  onContinue,
}: SelectionBarProps) {
  const totalPreview = selectedSeats.reduce((sum, seat) => sum + seat.price, 0);
  const incomplete =
    requiredQuantity !== null && selectedSeats.length !== requiredQuantity;
  const disabled = selectedSeats.length === 0 || incomplete;
  const label =
    selectedSeats.length === 1
      ? "Get this seat"
      : `Hold ${selectedSeats.length} seats`;

  return (
    <div
      className="pointer-events-auto rounded-2xl border border-white/10 bg-navy-950/85 p-4 shadow-soft-glow backdrop-blur-xl"
      data-testid="selection-bar"
    >
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-baseline gap-3">
          <span className="text-3xl font-bold leading-none text-teal-300">
            {sectionName?.replace("Section ", "") ?? event.sections[0]?.name ?? "—"}
          </span>
          <div className="leading-tight">
            <p className="text-sm font-semibold text-slate-100">
              {selectedSeats.length === 0
                ? "Pick your seats"
                : selectedSeats.length === 1
                  ? `Row ${selectedSeats[0].rowLabel} · Seat ${selectedSeats[0].seatNumber}`
                  : `${selectedSeats.length} seats selected`}
            </p>
            <p className="text-xs text-slate-400">
              {sectionName ?? event.venueDetails.name}
              {requiredQuantity !== null &&
                ` · pick exactly ${requiredQuantity} (max ${MAX_TICKETS_PER_BOOKING})`}
            </p>
          </div>
        </div>

        {selectedSeats.length > 0 && (
          <div className="flex max-w-md flex-wrap gap-1.5">
            {selectedSeats.map((seat) => (
              <button
                key={seat.eventSeatId}
                type="button"
                onClick={() => onRemoveSeat(seat.eventSeatId)}
                className="group flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-400/10 px-2.5 py-1 text-[11px] font-medium text-amber-200 transition-colors hover:border-rose-400/60 hover:bg-rose-400/10 hover:text-rose-200"
                aria-label={`Remove Row ${seat.rowLabel} Seat ${seat.seatNumber}`}
              >
                {seat.rowLabel}·{seat.seatNumber}
                <span aria-hidden className="text-amber-300/70 group-hover:text-rose-300">×</span>
              </button>
            ))}
          </div>
        )}

        <div className="ml-auto flex items-center gap-4">
          <div className="text-right">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">
              Total preview
            </p>
            <p className="text-lg font-bold text-slate-100" data-testid="total-preview">
              {formatCurrency(totalPreview)}
            </p>
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={onContinue}
            className={[
              "rounded-xl px-5 py-2.5 text-sm font-bold transition-all",
              disabled
                ? "cursor-not-allowed bg-white/5 text-slate-500"
                : "bg-amber-400 text-navy-950 shadow-soft-glow hover:bg-amber-300 active:scale-[0.98]",
            ].join(" ")}
          >
            {label}
          </button>
        </div>
      </div>
      {incomplete && selectedSeats.length > 0 && (
        <p className="mt-2 text-xs text-amber-300/90" role="status">
          Pick {requiredQuantity! - selectedSeats.length} more seat
          {requiredQuantity! - selectedSeats.length === 1 ? "" : "s"} to continue.
        </p>
      )}
    </div>
  );
}
