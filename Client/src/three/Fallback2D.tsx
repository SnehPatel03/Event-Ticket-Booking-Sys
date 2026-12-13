import { useMemo } from "react";

import { SEAT_COLORS_CSS } from "../lib/colors";
import { formatCurrency } from "../lib/format";
import type { Seat } from "../features/booking/types";

export interface Fallback2DProps {
  sectionName: string;
  seats: Seat[];
  selectedIds: string[];
  onToggleSeat(seat: Seat): void;
}

/**
 * Accessible SVG seat map used when WebGL is unavailable, the device is weak,
 * or the user prefers the 2D map. Same selection rules as the 3D picker.
 */
export function Fallback2D({ sectionName, seats, selectedIds, onToggleSeat }: Fallback2DProps) {
  const rows = useMemo(() => {
    const grouped = new Map<string, Seat[]>();
    [...seats]
      .sort((a, b) => {
        if (a.rowLabel !== b.rowLabel) return a.rowLabel.localeCompare(b.rowLabel);
        return Number(a.seatNumber) - Number(b.seatNumber);
      })
      .forEach((seat) => {
        if (!grouped.has(seat.rowLabel)) grouped.set(seat.rowLabel, []);
        grouped.get(seat.rowLabel)!.push(seat);
      });
    return [...grouped.entries()];
  }, [seats]);

  const seatSize = 26;
  const gap = 6;
  // Use a reduction instead of spreading a potentially large seat list into
  // Math.max, which can exceed the browser's function argument limit.
  const maxSeatsPerRow = rows.reduce(
    (max, [, rowSeats]) => Math.max(max, rowSeats.length),
    1,
  );
  const width = maxSeatsPerRow * (seatSize + gap) + 60;
  const height = Math.max(rows.length * (seatSize + gap) + 40, 80);

  if (seats.length === 0) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-paper p-6 text-center" data-testid="fallback-2d">
        <p className="text-sm font-semibold text-ink/70">No seats are available in this section.</p>
      </div>
    );
  }

  const colorFor = (seat: Seat) => {
    if (selectedIds.includes(seat.eventSeatId)) return SEAT_COLORS_CSS.selected;
    if (seat.status === "SOLD") return SEAT_COLORS_CSS.sold;
    if (seat.status === "HELD") return seat.heldByMe ? SEAT_COLORS_CSS.myHold : SEAT_COLORS_CSS.heldByOther;
    return SEAT_COLORS_CSS.available;
  };

  return (
    <div className="flex h-full w-full flex-col items-center overflow-auto bg-navy-950/60 p-6" data-testid="fallback-2d">
      <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-teal-300">
        {sectionName} — seat map
      </p>
      <svg
        role="group"
        aria-label={`Seat map for ${sectionName}`}
        width={width}
        height={height}
        className="max-w-full"
      >
        {rows.map(([rowLabel, rowSeats], rowIndex) => (
          <g key={rowLabel} transform={`translate(0, ${rowIndex * (seatSize + gap) + 8})`}>
            <text x={8} y={seatSize / 2 + 4} fill="#94a3b8" fontSize={13} fontWeight={600}>
              {rowLabel}
            </text>
            {rowSeats.map((seat, seatIndex) => {
              const unavailable = seat.status !== "AVAILABLE" && !selectedIds.includes(seat.eventSeatId);
              return (
                <rect
                  key={seat.eventSeatId}
                  x={44 + seatIndex * (seatSize + gap)}
                  y={0}
                  width={seatSize}
                  height={seatSize}
                  rx={7}
                  fill={colorFor(seat)}
                  opacity={unavailable ? 0.55 : 1}
                  role="button"
                  tabIndex={unavailable ? -1 : 0}
                  aria-label={`Row ${seat.rowLabel} seat ${seat.seatNumber}, ${formatCurrency(seat.price)}, ${
                    unavailable ? "unavailable" : selectedIds.includes(seat.eventSeatId) ? "selected" : "available"
                  }`}
                  className="cursor-pointer transition-transform focus:outline-none focus-visible:stroke-2 focus-visible:stroke-amber-300 hover:scale-110"
                  onClick={() => onToggleSeat(seat)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onToggleSeat(seat);
                    }
                  }}
                />
              );
            })}
          </g>
        ))}
      </svg>
      <p className="mt-4 text-xs text-slate-500">Front rows are closest to the stage. Teal = available, amber = yours.</p>
    </div>
  );
}
