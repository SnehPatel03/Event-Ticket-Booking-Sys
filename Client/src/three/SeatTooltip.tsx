import { Html } from "@react-three/drei";

import type { ApiSeat } from "../api/client";
import { formatMoney } from "../lib/format";

export function SeatTooltip({ seat }: { seat: ApiSeat }) {
  return (
    <Html position={[seat.posX, seat.posY + 1.1, seat.posZ]} center sprite>
      <div className="rounded-lg border border-white/10 bg-navy-950/90 px-2 py-1 text-[11px] text-white shadow-lg">
        Row {seat.rowLabel} · Seat {seat.seatNumber}
        <span className="ml-2 text-amber-200">{formatMoney(seat.price)}</span>
      </div>
    </Html>
  );
}
