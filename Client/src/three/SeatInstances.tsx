import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

import type { ApiSeat } from "../api/client";
import { seatColors } from "../lib/colors";
import { SeatTooltip } from "./SeatTooltip";

export function SeatInstances({
  seats = [],
  selectedSeatIds = [],
  focusedSeatId,
  onToggleSeat,
  onFocusSeat,
}: {
  seats?: ApiSeat[];
  selectedSeatIds?: string[];
  focusedSeatId?: string | null;
  onToggleSeat?(seat: ApiSeat): void;
  onFocusSeat?(seat: ApiSeat): void;
}) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const dummies = useRef(seats.map(() => new THREE.Object3D()));
  const hovered = seats.find((seat) => seat.eventSeatId === hoveredId);

  useEffect(() => {
    if (!mesh.current) return;
    const instance = mesh.current;
    seats.forEach((seat, index) => {
      const dummy = dummies.current[index] ?? new THREE.Object3D();
      dummies.current[index] = dummy;
      dummy.position.set(seat.posX, seat.posY + 0.35, seat.posZ);
      dummy.rotation.set(0, seat.rotation, 0);
      const active = selectedSeatIds.includes(seat.eventSeatId);
      const focused = focusedSeatId === seat.eventSeatId || hoveredId === seat.eventSeatId;
      dummy.scale.setScalar(focused ? 1.2 : 1);
      dummy.updateMatrix();
      instance.setMatrixAt(index, dummy.matrix);
      const color = active
        ? seatColors.selected
        : seat.status === "SOLD"
          ? seatColors.sold
          : seat.status === "HELD" && !seat.heldByMe
            ? seatColors.held
            : seat.heldByMe
              ? seatColors.heldByMe
              : seatColors.available;
      instance.setColorAt(
        index,
        new THREE.Color(focused && seat.status === "AVAILABLE" ? seatColors.hovered : color),
      );
    });
    instance.instanceMatrix.needsUpdate = true;
    if (instance.instanceColor) instance.instanceColor.needsUpdate = true;
  }, [seats, selectedSeatIds, focusedSeatId, hoveredId]);

  useEffect(() => {
    const instance = mesh.current;
    return () => {
      instance?.geometry.dispose();
      (instance?.material as THREE.Material | undefined)?.dispose();
    };
  }, []);

  return (
    <group>
      <instancedMesh
        ref={mesh}
        args={[undefined, undefined, seats.length]}
        castShadow
        receiveShadow
        onPointerMove={(event) => {
          if (event.instanceId !== undefined) setHoveredId(seats[event.instanceId]?.eventSeatId ?? null);
        }}
        onPointerOut={() => setHoveredId(null)}
        onClick={(event) => {
          event.stopPropagation();
          const seat = event.instanceId === undefined ? undefined : seats[event.instanceId];
          if (seat) {
            onFocusSeat?.(seat);
            onToggleSeat?.(seat);
          }
        }}
        onDoubleClick={(event) => {
          event.stopPropagation();
          const seat = event.instanceId === undefined ? undefined : seats[event.instanceId];
          if (seat) onFocusSeat?.(seat);
        }}
      >
        <boxGeometry args={[0.52, 0.35, 0.48]} />
        <meshStandardMaterial roughness={0.38} metalness={0.15} emissive="#042f2e" emissiveIntensity={0.35} />
      </instancedMesh>
      {hovered && (
        <SeatTooltip seat={hovered} />
      )}
    </group>
  );
}
