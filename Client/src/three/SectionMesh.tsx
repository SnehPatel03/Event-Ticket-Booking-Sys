import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";

import { gsap, usePrefersReducedMotion } from "../lib/gsap";
import { formatCurrency } from "../lib/format";
import { SECTION_COLORS } from "../lib/colors";
import type { EventSection } from "../features/events/types";
import type { SectionArcGeometry } from "../lib/venueGeometry";
import { buildArcStandGeometry } from "./arcStandGeometry";

export type SectionState = "idle" | "hover" | "selected" | "soldOut" | "unavailable";

const EMISSIVE: Record<SectionState, number> = {
  idle: 0.12,
  hover: 0.85,
  selected: 1.35,
  soldOut: 0.02,
  unavailable: 0,
};

const COLOR: Record<SectionState, number> = {
  idle: SECTION_COLORS.idle,
  hover: SECTION_COLORS.hover,
  selected: SECTION_COLORS.selected,
  soldOut: SECTION_COLORS.soldOut,
  unavailable: SECTION_COLORS.unavailable,
};

export interface SectionMeshProps {
  section: EventSection;
  geometry: SectionArcGeometry;
  state: SectionState;
  interactive: boolean;
  showLabel: boolean;
  surfaceOpacity?: number;
  onSelect: (sectionId: string) => void;
  onHover: (sectionId: string | null) => void;
}

export function SectionMesh({
  section,
  geometry,
  state,
  interactive,
  showLabel,
  surfaceOpacity = 1,
  onSelect,
  onHover,
}: SectionMeshProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.MeshStandardMaterial>(null);
  const liftTween = useRef<gsap.core.Tween | null>(null);
  const glowTween = useRef<gsap.core.Tween | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const [hovered, setHovered] = useState(false);

  const standGeometry = useMemo(
    () => buildArcStandGeometry(geometry),
    [geometry],
  );

  useEffect(() => {
    return () => {
      // Dispose per-section resources (geometry is per-tier shape but cheap).
      standGeometry.dispose();
      liftTween.current?.kill();
      glowTween.current?.kill();
    };
  }, [standGeometry]);

  // Hover glow + slight lift, animated with GSAP and interruptible.
  useEffect(() => {
    const mesh = meshRef.current;
    const material = materialRef.current;
    if (!mesh || !material) return;
    const targetLift = hovered && interactive ? 0.28 : 0;
    const targetGlow = EMISSIVE[state];
    liftTween.current?.kill();
    glowTween.current?.kill();
    if (reducedMotion) {
      mesh.position.y = targetLift;
      material.emissiveIntensity = targetGlow;
    } else {
      liftTween.current = gsap.to(mesh.position, {
        y: targetLift,
        duration: 0.45,
        ease: "power2.out",
      });
      glowTween.current = gsap.to(material, {
        emissiveIntensity: targetGlow,
        duration: 0.45,
        ease: "power2.out",
      });
    }
    material.opacity = surfaceOpacity;
    material.transparent = surfaceOpacity < 1;
    material.depthWrite = surfaceOpacity >= 1;
  }, [hovered, state, interactive, reducedMotion, surfaceOpacity]);

  useFrame(() => {
    // Selected sections breathe gently.
    const material = materialRef.current;
    if (!material) return;
    if (state === "selected" && !reducedMotion) {
      material.emissiveIntensity = 1.1 + Math.sin(performance.now() / 480) * 0.25;
    }
  });

  const cursor = interactive && state !== "soldOut" && state !== "unavailable" ? "pointer" : "default";

  return (
    <group>
      <mesh
        ref={meshRef}
        geometry={standGeometry}
        receiveShadow
        onPointerOver={(event) => {
          if (!interactive) return;
          event.stopPropagation();
          setHovered(true);
          onHover(section.id);
          document.body.style.cursor = cursor;
        }}
        onPointerOut={() => {
          setHovered(false);
          onHover(null);
          document.body.style.cursor = "default";
        }}
        onClick={(event) => {
          if (!interactive) return;
          event.stopPropagation();
          if (state === "soldOut" || state === "unavailable") return;
          onSelect(section.id);
        }}
      >
        <meshStandardMaterial
          ref={materialRef}
          color={COLOR[state]}
          emissive={new THREE.Color(COLOR[state])}
          emissiveIntensity={EMISSIVE[state]}
          roughness={0.7}
          metalness={0.15}
          side={THREE.DoubleSide}
        />
      </mesh>
      {showLabel && (
        <Html
          position={[geometry.labelPosition.x, geometry.labelPosition.y, geometry.labelPosition.z]}
          center
          occlude
          zIndexRange={[20, 0]}
          style={{ pointerEvents: interactive ? "auto" : "none" }}
        >
          <button
            type="button"
            onClick={() => interactive && onSelect(section.id)}
            className={[
              "-translate-y-1 whitespace-nowrap border-[3px] border-ink bg-white px-2.5 py-1 text-center text-[11px] font-black text-ink shadow-brutal transition-all",
              state === "selected"
                ? "bg-primary"
                : state === "hover"
                  ? "bg-primary"
                  : "",
              interactive ? "cursor-pointer hover:-translate-y-0.5" : "cursor-default",
            ].join(" ")}
          >
            <span className="block leading-tight">{section.name}</span>
            <span className="mt-0.5 block font-mono text-[9px] font-bold uppercase tracking-wide text-ink/80">
              from {formatCurrency(section.priceFrom)}
            </span>
          </button>
        </Html>
      )}
    </group>
  );
}
