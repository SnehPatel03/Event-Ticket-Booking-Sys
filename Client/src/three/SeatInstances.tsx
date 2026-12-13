import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { type ThreeEvent } from "@react-three/fiber";

import { gsap, usePrefersReducedMotion } from "../lib/gsap";
import { SEAT_COLORS, seatColorKey } from "../lib/colors";
import { useSeatFlashStore } from "../features/booking/useEventSocket";
import type { Seat } from "../features/booking/types";

export interface SeatInstancesProps {
  seats: Seat[];
  selectedIds: string[];
  hoveredId: string | null;
  keyboardFocusId: string | null;
  /** Changing this key replays the staggered reveal (e.g. section change). */
  revealKey: string;
  blockedSeat: { seatId: string; at: number } | null;
  onHover(seatId: string | null): void;
  onSelect(seat: Seat): void;
  onDoubleClick?(seat: Seat): void;
}

const SEAT_SIZE = 0.52;
const SEAT_HEIGHT = 0.6;

const reusableMatrix = new THREE.Matrix4();
const reusablePosition = new THREE.Vector3();
const reusableQuaternion = new THREE.Quaternion();
const reusableScale = new THREE.Vector3();
const reusableEuler = new THREE.Euler();
const reusableColor = new THREE.Color();

/**
 * One InstancedMesh per open section. Colours communicate status; raycasts
 * map instanceId → eventSeatId. Reveal stagger, hover lift, cap-reached shake
 * and my-hold pulse all run through the same matrix update.
 */
export function SeatInstances({
  seats,
  selectedIds,
  hoveredId,
  keyboardFocusId,
  revealKey,
  blockedSeat,
  onHover,
  onSelect,
  onDoubleClick,
}: SeatInstancesProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const revealRef = useRef({ t: 1 });
  const revealTween = useRef<gsap.core.Tween | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const seatIdByIndex = useMemo(() => seats.map((s) => s.eventSeatId), [seats]);
  const seatByIndex = useMemo(() => new Map(seats.map((s) => [s.eventSeatId, s])), [seats]);
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const geometry = useMemo(() => new THREE.BoxGeometry(SEAT_SIZE, SEAT_HEIGHT, SEAT_SIZE), []);
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        roughness: 0.55,
        metalness: 0.1,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
      revealTween.current?.kill();
    };
  }, [geometry, material]);

  // Staggered scale-in when a section opens.
  useEffect(() => {
    revealTween.current?.kill();
    if (reducedMotion) {
      revealRef.current.t = 1;
      return;
    }
    revealRef.current.t = 0;
    revealTween.current = gsap.to(revealRef.current, {
      t: 1,
      duration: 1.05,
      ease: "power2.out",
    });
  }, [revealKey, reducedMotion]);

  // Per-instance colours whenever statuses / selection change.
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    seats.forEach((seat, index) => {
      const key = seatColorKey(seat, {
        selected: selectedSet.has(seat.eventSeatId),
        hovered: hoveredId === seat.eventSeatId,
        focused: keyboardFocusId === seat.eventSeatId,
      });
      reusableColor.setHex(SEAT_COLORS[key]);
      mesh.setColorAt(index, reusableColor);
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [seats, selectedSet, hoveredId, keyboardFocusId]);

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const reveal = revealRef.current.t;
    const now = performance.now();
    const shakeActive =
      blockedSeat && blockedSeat.at > 0 && now - blockedSeat.at < 520 && reveal >= 1;

    for (let i = 0; i < seats.length; i += 1) {
      const seat = seats[i];
      const selected = selectedSet.has(seat.eventSeatId);
      const hovered = hoveredId === seat.eventSeatId;
      const focused = keyboardFocusId === seat.eventSeatId;

      // Reveal stagger: later seats start later.
      const stagger = (i / Math.max(1, seats.length)) * 0.55;
      const local = THREE.MathUtils.clamp((reveal - stagger) / 0.45, 0, 1);
      const eased = local * local * (3 - 2 * local);

      let scale = eased;
      let yOffset = 0;
      let xOffset = 0;
      if (eased >= 1) {
        if (hovered || focused) {
          scale = 1.22;
          yOffset = 0.14;
        } else if (selected) {
          scale = 1.12 + Math.sin(clock.elapsedTime * 3.2) * 0.05;
          yOffset = 0.06;
        } else if (seat.status === "HELD" && seat.heldByMe) {
          scale = 1.08 + Math.sin(clock.elapsedTime * 4) * 0.04;
        } else {
          scale = 1;
        }
      }

      if (shakeActive && blockedSeat && seat.eventSeatId === blockedSeat.seatId) {
        const elapsed = (now - blockedSeat.at) / 520;
        xOffset = Math.sin(elapsed * Math.PI * 7) * 0.14 * (1 - elapsed);
      }

      reusablePosition.set(seat.posX + xOffset, seat.posY + SEAT_HEIGHT / 2 + yOffset * eased, seat.posZ);
      reusableEuler.set(0, seat.rotation, 0);
      reusableQuaternion.setFromEuler(reusableEuler);
      reusableScale.setScalar(Math.max(0.001, scale));
      reusableMatrix.compose(reusablePosition, reusableQuaternion, reusableScale);
      mesh.setMatrixAt(i, reusableMatrix);
    }
    mesh.instanceMatrix.needsUpdate = true;

    // Amber pulse for my held seats + white flash for socket-updated seats.
    const flashes = useSeatFlashStore.getState().flashes;
    const flashWhite = new THREE.Color("#ffffff");
    let needsColorUpdate = false;
    seats.forEach((seat, i) => {
      if (seat.status === "HELD" && seat.heldByMe) {
        const pulse = 0.75 + Math.sin(clock.elapsedTime * 4 + i) * 0.25;
        reusableColor.setHex(SEAT_COLORS.myHold).multiplyScalar(pulse);
        mesh.setColorAt(i, reusableColor);
        needsColorUpdate = true;
      } else {
        const flashedAt = flashes[seat.eventSeatId];
        if (flashedAt !== undefined) {
          const age = now - flashedAt;
          if (age < 650) {
            const base = seatColorKey(seat, {
              selected: selectedSet.has(seat.eventSeatId),
              hovered: hoveredId === seat.eventSeatId,
              focused: keyboardFocusId === seat.eventSeatId,
            });
            reusableColor.setHex(SEAT_COLORS[base]).lerp(flashWhite, 1 - age / 650);
            mesh.setColorAt(i, reusableColor);
            needsColorUpdate = true;
          }
        }
      }
    });
    if (needsColorUpdate && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  const pickSeat = (event: ThreeEvent<PointerEvent | MouseEvent>): Seat | null => {
    if (event.instanceId === undefined) return null;
    const seatId = seatIdByIndex[event.instanceId];
    return seatByIndex.get(seatId) ?? null;
  };

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, Math.max(1, seats.length)]}
      castShadow={false}
      receiveShadow={false}
      frustumCulled={false}
      onPointerMove={(event) => {
        event.stopPropagation();
        const seat = pickSeat(event);
        if (seat) onHover(seat.eventSeatId);
      }}
      onPointerOut={() => onHover(null)}
      onClick={(event) => {
        event.stopPropagation();
        const seat = pickSeat(event);
        if (seat) onSelect(seat);
      }}
      onDoubleClick={(event) => {
        event.stopPropagation();
        const seat = pickSeat(event);
        if (seat) onDoubleClick?.(seat);
      }}
    />
  );
}
