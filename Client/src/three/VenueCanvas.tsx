import {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { useGLTF, useProgress } from "@react-three/drei";

import { usePrefersReducedMotion } from "../lib/gsap";
import { hasWebGlSupport } from "../lib/webgl";
import type { EventSummary } from "../features/events/types";
import type { Seat } from "../features/booking/types";
import { useBookingViewStore } from "../store/useBookingViewStore";
import { CameraRig } from "./CameraRig";
import { Effects } from "./Effects";
import { getOverviewCamera, getSceneForVenueType, venueScaleOf } from "./venueSceneRegistry";
import { QualityMonitor, qualityDprRange, useQualityStore } from "./hooks/useAdaptiveQuality";

export interface VenueCanvasProps {
  event: EventSummary;
  mode: "backdrop" | "picker";
  /** Seat detail for the first-person view (picker SEAT level). */
  focusedSeat?: Seat | null;
  onSelectSection?: (sectionId: string) => void;
  /** Extra 3D content (seat instances, tooltip) rendered inside the Canvas. */
  children?: ReactNode;
}

class VenueErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode; onCaught(): void },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.warn("[VenuX] venue scene failed, falling back", error);
    this.props.onCaught();
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function GLBVenue({ modelUrl }: { modelUrl: string }) {
  const gltf = useGLTF(modelUrl, true) as unknown as { scene: THREE.Group };
  useEffect(() => {
    return () => {
      gltf.scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        mesh.geometry?.dispose?.();
        const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(material)) material.forEach((m) => m.dispose());
        else material?.dispose();
      });
    };
  }, [gltf]);
  return <primitive object={gltf.scene} />;
}

function CanvasLoader() {
  const { active, progress } = useProgress();
  if (!active) return null;
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-navy-950/80 backdrop-blur-sm">
      <div className="flex flex-col items-center gap-3">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-ink/20 border-t-primary" />
        <p className="text-sm font-medium tracking-wide text-ink">
          Preparing venue… {Math.round(progress)}%
        </p>
      </div>
    </div>
  );
}

const No3DFallback = (
  <div className="flex h-full w-full items-center justify-center bg-paper p-6 text-center">
    <p className="max-w-sm text-sm text-ink/75">
      3D venue view is unavailable on this device. Use the 2D seat map in the
      booking flow to pick your seats.
    </p>
  </div>
);

/**
 * Shared venue canvas: WebGL check, branded loader, error boundary, adaptive
 * quality, three-level camera, procedural scenes (or GLB when the API provides
 * one) and the postprocessing stack.
 */
export function VenueCanvas({
  event,
  mode,
  focusedSeat,
  onSelectSection,
  children,
}: VenueCanvasProps) {
  const webglSupported = useMemo(hasWebGlSupport, []);
  const [contextLost, setContextLost] = useState(false);
  const [modelFailed, setModelFailed] = useState(false);
  const [sceneFailed, setSceneFailed] = useState(false);
  const tier = useQualityStore((s) => s.tier);
  const level = useBookingViewStore((s) => s.level);
  const selectedSectionId = useBookingViewStore((s) => s.selectedSectionId);
  const isFlying = useBookingViewStore((s) => s.isFlying);
  const resetView = useBookingViewStore((s) => s.reset);
  const reducedMotion = usePrefersReducedMotion();

  const venueType = event.venueDetails.venueType;
  const Scene = getSceneForVenueType(venueType);
  const venueScale = venueScaleOf(event.sections);
  const overview = getOverviewCamera(venueType, venueScale);
  const overviewScale = mode === "backdrop" && venueType !== "AUDITORIUM" ? 1.3 : 1;
  const cameraTarget = new THREE.Vector3(overview.target.x, overview.target.y, overview.target.z);
  const cameraPosition = new THREE.Vector3(overview.position.x, overview.position.y, overview.position.z)
    .sub(cameraTarget)
    .multiplyScalar(overviewScale)
    .add(cameraTarget);
  const lastMissedClick = useRef(0);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "default";
    };
  }, []);

  if (!webglSupported || contextLost) {
    return No3DFallback;
  }

  const useModel = !!event.layout.modelUrl && !modelFailed;
  const isDesktop =
    typeof window !== "undefined" &&
    window.innerWidth >= 1024 &&
    !(window.matchMedia?.("(pointer: coarse)").matches ?? false);
  // Idle scenes render on demand; anything animated (auto-orbit, picker
  // interaction, flights) keeps the loop running.
  const frameloop: "always" | "demand" =
    mode === "picker" || !reducedMotion ? "always" : "demand";

  // Double click on empty space returns to the overview. R3F gives us
  // onPointerMissed for single missed clicks; we detect the double tap.
  const handlePointerMissed = () => {
    if (mode !== "picker") return;
    const now = performance.now();
    if (now - lastMissedClick.current < 350) {
      resetView();
      lastMissedClick.current = 0;
    } else {
      lastMissedClick.current = now;
    }
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-navy-950">
      <CanvasLoader />
      <VenueErrorBoundary onCaught={() => setSceneFailed(true)} fallback={No3DFallback}>
        <Canvas
          dpr={qualityDprRange(tier)}
          shadows={isDesktop && tier >= 2}
          frameloop={frameloop}
          gl={{ antialias: true, powerPreference: "high-performance" }}
          camera={{
            fov: venueType === "AUDITORIUM" ? 43 : 50,
            near: 0.1,
            far: 600,
            position: [cameraPosition.x, cameraPosition.y, cameraPosition.z],
          }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
              setContextLost(true);
            });
          }}
          onPointerMissed={handlePointerMissed}
        >
          <VenueErrorBoundary onCaught={() => setModelFailed(true)} fallback={null}>
            <Suspense fallback={null}>
              {useModel ? <GLBVenue modelUrl={event.layout.modelUrl!} /> : null}
            </Suspense>
          </VenueErrorBoundary>
          {!useModel && !sceneFailed && (
            <Scene
              sections={event.sections}
              venueType={venueType}
              mode={mode}
              selectedSectionId={selectedSectionId}
              onSelectSection={onSelectSection ?? (() => {})}
              showLabels={mode === "picker" && level === "OVERVIEW"}
            />
          )}
          <CameraRig
            sections={event.sections}
            venueType={venueType}
            focusedSeat={focusedSeat ?? null}
            allowInput
            overviewScale={overviewScale}
          />
          {mode === "picker" && <QualityMonitor />}
          <group scale={[venueScale, 1, venueScale]}>{children}</group>
          <Effects tier={tier} seatView={mode === "picker" && level === "SEAT"} />
        </Canvas>
      </VenueErrorBoundary>
      {isFlying && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-10 animate-[venue-vignette_1.4s_ease-in-out] bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(3,8,18,0.85)_100%)]"
        />
      )}
    </div>
  );
}
