import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";

import { gsap, usePrefersReducedMotion } from "../lib/gsap";
import type { EventSection, VenueType } from "../features/events/types";
import type { Seat } from "../features/booking/types";
import { useBookingViewStore } from "../store/useBookingViewStore";
import { layoutVenue, sectionCameraPlacement } from "../lib/venueGeometry";
import { getControlsLimits, getOverviewCamera } from "./venueSceneRegistry";

export interface CameraRigProps {
  sections: EventSection[];
  venueType: VenueType;
  /** Seat currently viewed first-person (SEAT level). */
  focusedSeat: Seat | null;
  /** Backdrop mode disables user input but keeps the slow auto-orbit. */
  allowInput?: boolean;
  /** Pull the overview camera back to frame the venue in a wide preview. */
  overviewScale?: number;
}

interface CameraView {
  position: THREE.Vector3;
  target: THREE.Vector3;
}

const AUTO_ROTATE_SPEED = 0.45;

/**
 * Three-level camera: OVERVIEW (tilted, auto-rotating), SECTION (API camera
 * framing), SEAT (first-person with limited look-around). GSAP flights are
 * interruptible: the previous tween is always killed first.
 */
export function CameraRig({ sections, venueType, focusedSeat, allowInput = true, overviewScale = 1 }: CameraRigProps) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const level = useBookingViewStore((s) => s.level);
  const selectedSectionId = useBookingViewStore((s) => s.selectedSectionId);
  const setFlying = useBookingViewStore((s) => s.setFlying);
  const [autoRotate, setAutoRotate] = useState(true);

  const section = useMemo(
    () => sections.find((s) => s.id === selectedSectionId) ?? null,
    [sections, selectedSectionId],
  );

  const view = useMemo<CameraView>(() => {
    if (level === "SEAT" && focusedSeat) {
      const look = focusedSeat.viewMetadata.lookAt;
      const eye = new THREE.Vector3(
        focusedSeat.posX,
        focusedSeat.posY + focusedSeat.viewMetadata.eyeHeight,
        focusedSeat.posZ,
      );
      // Nudge forward slightly so we sit "in" the seat, not inside its mesh.
      const forward = new THREE.Vector3(look.x, look.y, look.z)
        .sub(eye)
        .normalize()
        .multiplyScalar(0.45);
      eye.add(forward);
      return { position: eye, target: new THREE.Vector3(look.x, look.y, look.z) };
    }
    if (level === "SECTION" && section) {
      // In the stadium, frame the section from the field side so the camera
      // looks at the seating face instead of approaching the back wall. The
      // layout is the same deterministic layout used to draw the section.
      if (venueType === "STADIUM") {
        const geometry = layoutVenue(venueType, sections).sections.get(section.id);
        if (geometry) {
          const radialX = Math.sin(geometry.centerAngle);
          const radialZ = Math.cos(geometry.centerAngle);
          const targetRadius = geometry.radiusX + geometry.rows * geometry.rowDepth * 0.5;
          const target = new THREE.Vector3(
            radialX * targetRadius,
            geometry.baseY + geometry.rows * geometry.rowRise * 0.55,
            radialZ * targetRadius,
          );
          const cameraRadius = Math.max(
            1,
            geometry.radiusX - geometry.rows * geometry.rowDepth * 0.5 - 7,
          );
          const position = new THREE.Vector3(
            radialX * cameraRadius,
            target.y + 8,
            radialZ * cameraRadius,
          );
          return { position, target };
        }
      }
      // Auditorium camera coordinates may come from older mock records. Use
      // the current row layout so every section is viewed from inside the
      // hall, behind its seats, looking forward toward the stage.
      if (venueType === "AUDITORIUM") {
        const geometry = layoutVenue(venueType, sections).sections.get(section.id);
        if (geometry) {
          const placement = sectionCameraPlacement(geometry);
          return {
            position: new THREE.Vector3(placement.position.x, placement.position.y, placement.position.z),
            target: new THREE.Vector3(placement.target.x, placement.target.y, placement.target.z),
          };
        }
      }
      return {
        position: new THREE.Vector3(
          section.cameraPosition.x,
          section.cameraPosition.y,
          section.cameraPosition.z,
        ),
        target: new THREE.Vector3(
          section.cameraTarget.x,
          section.cameraTarget.y,
          section.cameraTarget.z,
        ),
      };
    }
    const overview = getOverviewCamera(venueType);
    const target = new THREE.Vector3(overview.target.x, overview.target.y, overview.target.z);
    const position = new THREE.Vector3(overview.position.x, overview.position.y, overview.position.z);
    position.sub(target).multiplyScalar(overviewScale).add(target);
    return {
      position,
      target,
    };
  }, [level, section, focusedSeat, venueType, overviewScale, sections]);

  // Seat-view look-around limits around the initial bearing.
  const seatLimits = useMemo(() => {
    if (level !== "SEAT" || !focusedSeat) return null;
    const look = focusedSeat.viewMetadata.lookAt;
    const eye = new THREE.Vector3(
      focusedSeat.posX,
      focusedSeat.posY + focusedSeat.viewMetadata.eyeHeight,
      focusedSeat.posZ,
    );
    const target = new THREE.Vector3(look.x, look.y, look.z);
    const azimuth = Math.atan2(eye.x - target.x, eye.z - target.z);
    const polar = Math.acos(
      THREE.MathUtils.clamp((eye.y - target.y) / eye.distanceTo(target), -1, 1),
    );
    const distance = eye.distanceTo(target);
    return {
      minAzimuthAngle: azimuth - 0.65,
      maxAzimuthAngle: azimuth + 0.65,
      minPolarAngle: Math.max(0.15, polar - 0.35),
      maxPolarAngle: Math.min(Math.PI - 0.15, polar + 0.35),
      minDistance: distance,
      maxDistance: distance,
    };
  }, [level, focusedSeat]);

  const overviewLimits = getControlsLimits(venueType, "OVERVIEW");
  const sectionLimits = getControlsLimits(venueType, "SECTION");

  useEffect(() => {
    const controls = controlsRef.current;
    tweenRef.current?.kill();
    setAutoRotate(level === "OVERVIEW");

    if (reducedMotion) {
      // Reduced motion: jump cuts instead of flights.
      camera.position.copy(view.position);
      controls?.target.copy(view.target);
      controls?.update();
      setFlying(false);
      return;
    }

    const start = {
      px: camera.position.x,
      py: camera.position.y,
      pz: camera.position.z,
      tx: controls?.target.x ?? view.target.x,
      ty: controls?.target.y ?? view.target.y,
      tz: controls?.target.z ?? view.target.z,
    };
    const travel = camera.position.distanceTo(view.position);
    const duration = THREE.MathUtils.clamp(0.8 + travel / 45, 1.2, 1.8);
    setFlying(true);
    tweenRef.current = gsap.to(start, {
      px: view.position.x,
      py: view.position.y,
      pz: view.position.z,
      tx: view.target.x,
      ty: view.target.y,
      tz: view.target.z,
      duration,
      ease: "power3.inOut",
      onUpdate: () => {
        camera.position.set(start.px, start.py, start.pz);
        if (controls) {
          controls.target.set(start.tx, start.ty, start.tz);
          controls.update();
        } else {
          camera.lookAt(start.tx, start.ty, start.tz);
        }
      },
      onComplete: () => setFlying(false),
    });
    return () => {
      tweenRef.current?.kill();
    };
  }, [view, reducedMotion, camera, setFlying, level]);

  useEffect(() => {
    return () => {
      tweenRef.current?.kill();
    };
  }, []);

  const isSeatView = level === "SEAT" && !!seatLimits;

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={allowInput}
      enableDamping
      dampingFactor={0.09}
      enablePan={false}
      autoRotate={autoRotate && !reducedMotion}
      autoRotateSpeed={AUTO_ROTATE_SPEED}
      minPolarAngle={isSeatView ? seatLimits!.minPolarAngle : level === "OVERVIEW" ? overviewLimits.minPolarAngle : sectionLimits.minPolarAngle}
      maxPolarAngle={isSeatView ? seatLimits!.maxPolarAngle : level === "OVERVIEW" ? overviewLimits.maxPolarAngle : sectionLimits.maxPolarAngle}
      minDistance={isSeatView ? seatLimits!.minDistance : level === "OVERVIEW" ? overviewLimits.minDistance : sectionLimits.minDistance}
      maxDistance={isSeatView ? seatLimits!.maxDistance : level === "OVERVIEW" ? overviewLimits.maxDistance : sectionLimits.maxDistance}
      minAzimuthAngle={isSeatView ? seatLimits!.minAzimuthAngle : level === "OVERVIEW" ? overviewLimits.minAzimuthAngle ?? -Infinity : sectionLimits.minAzimuthAngle ?? -Infinity}
      maxAzimuthAngle={isSeatView ? seatLimits!.maxAzimuthAngle : level === "OVERVIEW" ? overviewLimits.maxAzimuthAngle ?? Infinity : sectionLimits.maxAzimuthAngle ?? Infinity}
      enableZoom={!isSeatView}
      onStart={() => {
        // Any manual interaction stops the idle auto-rotation.
        if (autoRotate) setAutoRotate(false);
      }}
    />
  );
}
