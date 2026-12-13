import { Html } from "@react-three/drei";
import { Check, LockKeyhole, X } from "lucide-react";
import * as THREE from "three";

import { NeoTooltipCard } from "../components/ui/NeoTooltipCard";
import { formatCurrency } from "../lib/format";
import type { Seat } from "../features/booking/types";

type SeatTooltipStatus = "Available" | "Selected" | "Held" | "Booked";

const TOOLTIP_WIDTH = 220;
const TOOLTIP_HEIGHT = 160;
const TOOLTIP_GAP = 14;
const VIEWPORT_GUTTER = 8;
const projectedPosition = new THREE.Vector3();

/** Anchor the card beside the seat, flipping sides and clamping to the canvas. */
function calculateSeatTooltipPosition(
  object: THREE.Object3D,
  camera: THREE.Camera,
  size: { width: number; height: number },
): [number, number] {
  object.getWorldPosition(projectedPosition).project(camera);
  const seatX = (projectedPosition.x * 0.5 + 0.5) * size.width;
  const seatY = (-projectedPosition.y * 0.5 + 0.5) * size.height;
  const placeRight = seatX + TOOLTIP_GAP + TOOLTIP_WIDTH <= size.width - VIEWPORT_GUTTER;
  const rawX = placeRight
    ? seatX + TOOLTIP_GAP
    : seatX - TOOLTIP_GAP - TOOLTIP_WIDTH;
  const above = seatY - TOOLTIP_GAP - TOOLTIP_HEIGHT >= VIEWPORT_GUTTER;
  const rawY = above
    ? seatY - TOOLTIP_GAP - TOOLTIP_HEIGHT
    : seatY + TOOLTIP_GAP;
  const x = THREE.MathUtils.clamp(rawX, VIEWPORT_GUTTER, Math.max(VIEWPORT_GUTTER, size.width - TOOLTIP_WIDTH - VIEWPORT_GUTTER));
  const y = THREE.MathUtils.clamp(rawY, VIEWPORT_GUTTER, Math.max(VIEWPORT_GUTTER, size.height - TOOLTIP_HEIGHT - VIEWPORT_GUTTER));
  return [x, y];
}

export function SeatTooltip({
  seat,
  selected = false,
  limitReached = false,
}: {
  seat: Seat;
  selected?: boolean;
  limitReached?: boolean;
}) {
  const status: SeatTooltipStatus = seat.status === "SOLD"
    ? "Booked"
    : seat.status === "HELD"
      ? "Held"
      : selected
        ? "Selected"
        : "Available";
  const Icon = status === "Available" || status === "Selected"
    ? Check
    : status === "Held"
      ? LockKeyhole
      : X;
  const statusClass = status === "Available"
    ? "bg-available"
    : status === "Selected"
      ? "bg-primary"
      : status === "Held"
        ? "bg-[#ff8fa3]"
        : "bg-ink text-white";
  const reason = seat.status === "SOLD"
    ? "Already booked"
    : seat.status === "HELD" && !seat.heldByMe
      ? "Held by someone else for a few minutes"
      : null;

  return (
    <Html
      position={[seat.posX, seat.posY + 1.5, seat.posZ]}
      calculatePosition={calculateSeatTooltipPosition}
      zIndexRange={[40, 10]}
      style={{ pointerEvents: "none" }}
    >
      <NeoTooltipCard arrow={false} className="w-[220px] whitespace-normal px-3 py-2.5">
        <p className="font-mono text-[11px] font-bold uppercase tracking-tight">
          Row {seat.rowLabel} · Seat {seat.seatNumber}
        </p>
        <p className="mt-1 font-mono text-base font-bold">{formatCurrency(seat.price)}</p>
        <p className={`mt-1 inline-flex items-center gap-1.5 border-2 border-ink px-2 py-0.5 text-xs font-bold ${statusClass}`}>
          <Icon aria-hidden="true" size={13} strokeWidth={3} />
          {status}
        </p>
        {reason && <p className="mt-1 max-w-56 whitespace-normal text-xs font-medium">{reason}</p>}
        {limitReached && seat.status === "AVAILABLE" && !selected && (
          <p className="mt-1 border-t-2 border-ink pt-1 text-xs font-bold">Limit reached: 6 of 6 seats</p>
        )}
      </NeoTooltipCard>
    </Html>
  );
}
