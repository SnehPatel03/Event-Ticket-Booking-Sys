import { Html } from "@react-three/drei";

import { formatCurrency } from "../lib/format";
import type { Seat } from "../features/booking/types";

const STATUS_LABEL: Record<Seat["status"], string> = {
  AVAILABLE: "Available",
  HELD: "Held",
  SOLD: "Sold",
};

export function SeatTooltip({ seat }: { seat: Seat }) {
  const mine = seat.status === "HELD" && seat.heldByMe;
  return (
    <Html
      position={[seat.posX, seat.posY + 1.5, seat.posZ]}
      center
      distanceFactor={26}
      zIndexRange={[40, 10]}
      style={{ pointerEvents: "none" }}
    >
      <div
        role="status"
        className="pointer-events-none whitespace-nowrap rounded-lg border border-teal-300/30 bg-navy-950/90 px-3 py-2 text-xs shadow-soft-glow backdrop-blur-md"
      >
        <p className="font-semibold text-slate-100">
          Row {seat.rowLabel} · Seat {seat.seatNumber}
        </p>
        <p className="mt-0.5 text-teal-300">{formatCurrency(seat.price)}</p>
        <p className={`mt-0.5 ${mine ? "text-amber-300" : seat.status === "AVAILABLE" ? "text-slate-400" : "text-rose-300"}`}>
          {mine ? "Held by you" : STATUS_LABEL[seat.status]}
        </p>
      </div>
    </Html>
  );
}
