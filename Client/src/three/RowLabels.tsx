import { useMemo } from "react";
import { Html } from "@react-three/drei";

import type { Seat } from "../features/booking/types";

/**
 * Physical row letters at the aisle end of every row — the same letters a
 * fan would find printed on the real seats (Row A, B, C… away from the
 * stage/pitch), so a "B3" selection maps 1:1 to the physical world.
 */
export function RowLabels({ seats }: { seats: Seat[] }) {
  const rows = useMemo(() => {
    const firstByRow = new Map<string, Seat>();
    seats.forEach((seat) => {
      const current = firstByRow.get(seat.rowLabel);
      if (!current || Number(seat.seatNumber) < Number(current.seatNumber)) {
        firstByRow.set(seat.rowLabel, seat);
      }
    });
    return [...firstByRow.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [seats]);

  return (
    <group>
      {rows.map(([label, seat]) => {
        const look = seat.viewMetadata.lookAt;
        const dx = seat.posX - look.x;
        const dz = seat.posZ - look.z;
        const length = Math.hypot(dx, dz) || 1;
        const x = seat.posX + (dx / length) * 1.7;
        const z = seat.posZ + (dz / length) * 1.7;
        return (
          <Html
            key={label}
            position={[x, seat.posY + 0.15, z]}
            center
            distanceFactor={20}
            zIndexRange={[15, 0]}
            style={{ pointerEvents: "none" }}
          >
            <span
              aria-hidden
              className="rounded bg-navy-950/75 px-1.5 py-0.5 text-[11px] font-bold text-slate-300 backdrop-blur-sm"
            >
              {label}
            </span>
          </Html>
        );
      })}
    </group>
  );
}
