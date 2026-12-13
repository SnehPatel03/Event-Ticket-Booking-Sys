import { Canvas } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { Component, Suspense, useEffect, useState } from "react";
import type { ReactNode } from "react";

import { CameraRig } from "./CameraRig";
import { detectWebGL } from "./detectWebGL";
import { Effects } from "./Effects";
import { Fallback2D } from "./Fallback2D";
import { useSectionLayout } from "./hooks/useSectionLayout";
import { SeatInstances } from "./SeatInstances";
import { SectionMesh } from "./SectionMesh";
import type { VenueCanvasProps, VenueSection, VenueViewLevel } from "./types";
import { getSceneComponent } from "./venueScenes";

export type { VenueCanvasProps, VenueSection, VenueViewLevel };

class VenueErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function VenueLoader() {
  return (
    <div className="grid h-full min-h-[420px] place-items-center bg-[#050d17] text-sm text-teal-100">
      Lighting the venue…
    </div>
  );
}

export function VenueCanvas({
  venueType,
  sections,
  selectedSectionId,
  onSelectSection,
  seats = [],
  selectedSeatIds = [],
  focusedSeatId,
  onToggleSeat,
  onFocusSeat,
  viewLevel = "OVERVIEW",
  className = "h-[60vh] min-h-[420px] w-full",
  modelUrl,
  mode = "picker",
}: VenueCanvasProps) {
  const [fallback, setFallback] = useState(false);
  const [animating, setAnimating] = useState(false);
  const desktop = typeof window !== "undefined" && window.matchMedia("(min-width: 768px)").matches;

  useEffect(() => {
    setFallback(!detectWebGL());
  }, []);

  useEffect(() => {
    setAnimating(true);
    const timer = window.setTimeout(() => setAnimating(false), 1800);
    return () => window.clearTimeout(timer);
  }, [viewLevel, selectedSectionId, focusedSeatId]);

  const fallbackMap = (
    <Fallback2D
      sections={sections}
      seats={seats}
      selectedSectionId={selectedSectionId}
      selectedSeatIds={selectedSeatIds}
      onSelectSection={onSelectSection}
      onToggleSeat={onToggleSeat}
    />
  );

  if (fallback) return fallbackMap;

  return (
    <VenueErrorBoundary fallback={fallbackMap}>
      <div className={`relative overflow-hidden rounded-3xl border border-white/10 bg-[#050d17] ${className}`}>
        <Suspense fallback={<VenueLoader />}>
          <Canvas
            shadows={desktop && mode === "picker"}
            dpr={[1, 2]}
            frameloop={animating || mode === "backdrop" ? "always" : "demand"}
            camera={{ position: [0, 19, 27], fov: 43, near: 0.1, far: 180 }}
            gl={{ antialias: true, powerPreference: "high-performance", alpha: false }}
            fallback={fallbackMap}
            aria-label="Interactive 3D venue"
          >
            <color attach="background" args={["#050d17"]} />
            <fog attach="fog" args={["#07111f", 34, 95]} />
            <ambientLight intensity={0.8} />
            <directionalLight
              position={[8, 18, 12]}
              intensity={1.5}
              castShadow={desktop}
              shadow-mapSize={[1024, 1024]}
            />
            <pointLight position={[-15, 15, -15]} color="#23d7c5" intensity={100} distance={50} />
            <VenueWorld
              venueType={venueType}
              sections={sections}
              selectedSectionId={selectedSectionId}
              onSelectSection={mode === "picker" ? onSelectSection : undefined}
              seats={mode === "picker" ? seats : []}
              selectedSeatIds={selectedSeatIds}
              focusedSeatId={focusedSeatId}
              onToggleSeat={onToggleSeat}
              onFocusSeat={onFocusSeat}
              viewLevel={viewLevel}
              modelUrl={modelUrl}
              mode={mode}
            />
            <CameraRig
              viewLevel={viewLevel}
              sections={sections}
              selectedSectionId={selectedSectionId}
              focusedSeatId={focusedSeatId}
              seats={seats}
              mode={mode}
            />
            <Effects enabled={mode === "picker"} viewLevel={viewLevel} />
          </Canvas>
        </Suspense>
        <div className="pointer-events-none absolute left-4 top-4 rounded-full border border-white/10 bg-navy-950/70 px-3 py-1.5 text-xs font-medium text-slate-300 backdrop-blur">
          Drag to explore · Scroll to zoom
        </div>
      </div>
    </VenueErrorBoundary>
  );
}

function VenueWorld(props: VenueCanvasProps) {
  const Scene = getSceneComponent(props.venueType);
  const layout = useSectionLayout(
    props.sections.map((section) => ({ id: section.id, name: section.name, order: section.order })),
    props.venueType,
  );
  const interactive = props.mode !== "backdrop";

  return (
    <group>
      {props.modelUrl ? (
        <VenueErrorBoundary fallback={<Scene />}>
          <VenueModel url={props.modelUrl} />
        </VenueErrorBoundary>
      ) : (
        <Scene />
      )}
      {interactive && (
        <SectionMesh
          venueType={props.venueType}
          sections={props.sections}
          layout={layout}
          selectedSectionId={props.selectedSectionId}
          onSelectSection={props.onSelectSection}
        />
      )}
      {interactive && Boolean(props.seats?.length) && (
        <SeatInstances
          seats={props.seats}
          selectedSeatIds={props.selectedSeatIds}
          focusedSeatId={props.focusedSeatId}
          onToggleSeat={props.onToggleSeat}
          onFocusSeat={props.onFocusSeat}
        />
      )}
    </group>
  );
}

function VenueModel({ url }: { url: string }) {
  const { scene } = useGLTF(url, true);
  return <primitive object={scene} dispose={null} />;
}
