import type { ApiSeat } from "../../api/client";
import { formatMoney } from "../../lib/format";

export function SelectionBar({
  sectionName,
  seats,
  quantity,
  onRemove,
  onHold,
  disabled,
}: {
  sectionName?: string;
  seats: ApiSeat[];
  quantity: number;
  onRemove(seat: ApiSeat): void;
  onHold(): void;
  disabled: boolean;
}) {
  const preview = seats.reduce((sum, seat) => sum + seat.price, 0);
  const focused = seats.at(-1);
  const label = seats.length === 1 ? "Get this seat" : `Hold ${seats.length} seats`;

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-navy-950/95 px-4 py-4 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-3xl font-black text-white">{sectionName ?? "Choose a section"}</p>
          <p className="mt-1 text-sm text-slate-300">
            {focused ? `Row ${focused.rowLabel} · Seat ${focused.seatNumber}` : `${seats.length} of ${quantity} seats`}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {seats.map((seat) => (
              <button
                key={seat.eventSeatId}
                type="button"
                onClick={() => onRemove(seat)}
                className="rounded-full bg-amber-400/15 px-3 py-1 text-xs text-amber-100"
              >
                {seat.rowLabel}
                {seat.seatNumber} ×
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-4">
          <p className="text-lg font-bold text-amber-200">{formatMoney(preview)}</p>
          <button
            type="button"
            disabled={disabled}
            onClick={onHold}
            className="rounded-xl bg-amber-400 px-6 py-3 font-bold text-navy-950 disabled:opacity-50"
          >
            {label}
          </button>
        </div>
      </div>
    </div>
  );
}
