import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";

import type { ApiSeat } from "../api/client";
import { gsap, killTimeline, prefersReducedMotion } from "../lib/gsap";
import type { VenueSection, VenueViewLevel } from "./types";

export function CameraRig({
  viewLevel = "OVERVIEW",
  sections,
  selectedSectionId,
  focusedSeatId,
  seats,
  mode = "picker",
}: {
  viewLevel?: VenueViewLevel;
  sections: VenueSection[];
  selectedSectionId?: string | null;
  focusedSeatId?: string | null;
  seats: ApiSeat[];
  mode?: "backdrop" | "picker";
}) {
  const { camera, invalidate } = useThree();
  const controls = useRef<OrbitControlsImpl>(null);
  const resumeRotate = useRef<number | null>(null);
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const [autoRotate, setAutoRotate] = useState(viewLevel === "OVERVIEW");
  const target = useRef(new THREE.Vector3(0, 0, 0));

  useEffect(() => {
    setAutoRotate(viewLevel === "OVERVIEW");
    if (resumeRotate.current !== null) window.clearTimeout(resumeRotate.current);
    return () => {
      if (resumeRotate.current !== null) window.clearTimeout(resumeRotate.current);
    };
  }, [viewLevel]);

  useEffect(() => {
    const nextPosition = new THREE.Vector3(0, 19, 27);
    const nextTarget = new THREE.Vector3(0, 0, 0);
    if (viewLevel === "SECTION") {
      const section = sections.find((item) => item.id === selectedSectionId);
      const position = section?.cameraPosition as { x?: number; y?: number; z?: number } | undefined;
      const look = section?.cameraTarget as { x?: number; y?: number; z?: number } | undefined;
      nextPosition.set(position?.x ?? 0, position?.y ?? 11, position?.z ?? 18);
      nextTarget.set(look?.x ?? 0, look?.y ?? 2, look?.z ?? 0);
    } else if (viewLevel === "SEAT") {
      const seat = seats.find((item) => item.eventSeatId === focusedSeatId);
      const meta = seat?.viewMetadata as { eyeHeight?: number; lookAt?: { x: number; y: number; z: number } } | undefined;
      nextPosition.set(seat?.posX ?? 0, (seat?.posY ?? 0) + (meta?.eyeHeight ?? 1.45), seat?.posZ ?? 9);
      if (meta?.lookAt) nextTarget.set(meta.lookAt.x, meta.lookAt.y, meta.lookAt.z);
      else nextTarget.set(seat?.posX ?? 0, (seat?.posY ?? 0) + 1.2, (seat?.posZ ?? 9) - 6);
    }

    killTimeline(timeline.current);
    if (prefersReducedMotion()) {
      camera.position.copy(nextPosition);
      target.current.copy(nextTarget);
      if (controls.current) {
        controls.current.target.copy(nextTarget);
        controls.current.update();
      }
      invalidate();
      return;
    }

    timeline.current = gsap.timeline({
      onUpdate: invalidate,
      onComplete: () => {
        timeline.current = null;
      },
    });
    timeline.current.to(camera.position, {
      x: nextPosition.x,
      y: nextPosition.y,
      z: nextPosition.z,
      duration: 1.4,
      ease: "power3.inOut",
    }, 0);
    timeline.current.to(target.current, {
      x: nextTarget.x,
      y: nextTarget.y,
      z: nextTarget.z,
      duration: 1.4,
      ease: "power3.inOut",
    }, 0);

    return () => {
      killTimeline(timeline.current);
      timeline.current = null;
    };
  }, [viewLevel, sections, selectedSectionId, focusedSeatId, seats, camera, invalidate]);

  useFrame(() => {
    if (controls.current) {
      controls.current.target.copy(target.current);
      controls.current.update();
    }
  });

  const reduced = prefersReducedMotion();
  return (
    <OrbitControls
      ref={controls}
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      minDistance={viewLevel === "SEAT" ? 0.2 : 7}
      maxDistance={viewLevel === "SEAT" ? 2.4 : 48}
      maxPolarAngle={Math.PI * 0.49}
      autoRotate={mode === "backdrop" || (autoRotate && viewLevel === "OVERVIEW" && !reduced)}
      autoRotateSpeed={mode === "backdrop" ? 0.18 : 0.28}
      onStart={() => {
        setAutoRotate(false);
        if (resumeRotate.current !== null) window.clearTimeout(resumeRotate.current);
      }}
      onEnd={() => {
        if (viewLevel === "OVERVIEW") {
          resumeRotate.current = window.setTimeout(() => setAutoRotate(true), 4500);
        }
      }}
    />
  );
}
