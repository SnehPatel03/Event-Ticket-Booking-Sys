import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Stars, useGLTF } from "@react-three/drei";
import { Component, Suspense, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";

import type { ApiSeat } from "../api/client";
import type { EventSummary } from "../features/events/types";
import type { VenueType } from "./venueSceneRegistry";
import { useSectionLayout } from "./hooks/useSectionLayout";

export type VenueSection = EventSummary["sections"][number];
export type VenueViewLevel = "OVERVIEW" | "SECTION" | "SEAT";

export interface VenueCanvasProps {
  venueType: VenueType;
  sections: VenueSection[];
  selectedSectionId?: string | null;
  onSelectSection?(sectionId: string): void;
  seats?: ApiSeat[];
  selectedSeatIds?: string[];
  focusedSeatId?: string | null;
  onToggleSeat?(seat: ApiSeat): void;
  onFocusSeat?(seat: ApiSeat): void;
  viewLevel?: VenueViewLevel;
  className?: string;
  modelUrl?: string | null;
}

type FallbackVenueProps = Pick<
  VenueCanvasProps,
  "sections" | "selectedSectionId" | "selectedSeatIds" | "onSelectSection" | "onToggleSeat"
> & { seats: ApiSeat[] };
type CameraRigProps = Pick<VenueCanvasProps, "viewLevel" | "sections" | "selectedSectionId" | "focusedSeatId"> & { seats: ApiSeat[] };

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
}: VenueCanvasProps) {
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    try {
      const canvas = document.createElement("canvas");
      setFallback(!canvas.getContext("webgl2") && !canvas.getContext("webgl"));
    } catch {
      setFallback(true);
    }
  }, []);

  if (fallback) {
    return (
      <FallbackVenueMap
        sections={sections}
        seats={seats}
        selectedSectionId={selectedSectionId}
        selectedSeatIds={selectedSeatIds}
        onSelectSection={onSelectSection}
        onToggleSeat={onToggleSeat}
      />
    );
  }

  return (
    <div className={`relative overflow-hidden rounded-3xl border border-white/10 bg-[#050d17] ${className}`}>
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [0, 19, 27], fov: 43, near: 0.1, far: 180 }}
        gl={{ antialias: true, powerPreference: "high-performance", alpha: false }}
        fallback={<FallbackVenueMap sections={sections} seats={seats} selectedSeatIds={selectedSeatIds} selectedSectionId={selectedSectionId} onSelectSection={onSelectSection} onToggleSeat={onToggleSeat} />}
        aria-label="Interactive 3D venue"
      >
        <color attach="background" args={["#050d17"]} />
        <fog attach="fog" args={["#07111f", 34, 95]} />
        <ambientLight intensity={0.8} />
        <directionalLight position={[8, 18, 12]} intensity={1.5} castShadow shadow-mapSize={[1024, 1024]} />
        <pointLight position={[-15, 15, -15]} color="#23d7c5" intensity={100} distance={50} />
        <Suspense fallback={null}>
          <Stars radius={90} depth={45} count={850} factor={2.2} saturation={0.2} fade speed={0.25} />
          <VenueWorld
            venueType={venueType}
            sections={sections}
            selectedSectionId={selectedSectionId}
            onSelectSection={onSelectSection}
            seats={seats}
            selectedSeatIds={selectedSeatIds}
            focusedSeatId={focusedSeatId}
            onToggleSeat={onToggleSeat}
            onFocusSeat={onFocusSeat}
            viewLevel={viewLevel}
          />
          <CameraRig viewLevel={viewLevel} sections={sections} selectedSectionId={selectedSectionId} focusedSeatId={focusedSeatId} seats={seats} />
        </Suspense>
      </Canvas>
      <div className="pointer-events-none absolute left-4 top-4 rounded-full border border-white/10 bg-navy-950/70 px-3 py-1.5 text-xs font-medium text-slate-300 backdrop-blur">
        Drag to explore · Scroll to zoom
      </div>
    </div>
  );
}

function VenueWorld(props: VenueCanvasProps) {
  return (
    <group>
      {props.modelUrl ? <VenueModelBoundary fallback={<ProceduralScene venueType={props.venueType} />}><VenueModel url={props.modelUrl} /></VenueModelBoundary> : <ProceduralScene venueType={props.venueType} />}
      <InteractiveSections {...props} />
      {Boolean(props.seats?.length) && <SeatInstances {...props} />}
    </group>
  );
}

function ProceduralScene({ venueType }: { venueType: VenueType }) {
  return venueType === "STADIUM" ? <StadiumScene /> : venueType === "THEATRE" ? <TheatreScene /> : <AuditoriumScene />;
}

function VenueModel({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  return <primitive object={scene} dispose={null} />;
}

class VenueModelBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function StadiumScene() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.15, 0]} receiveShadow>
        <planeGeometry args={[15, 9]} />
        <meshStandardMaterial color="#12844d" roughness={0.92} />
      </mesh>
      {Array.from({ length: 9 }, (_, index) => (
        <mesh key={`stripe-${index}`} rotation={[-Math.PI / 2, 0, 0]} position={[-6.7 + index * 1.68, -0.13, 0]}>
          <planeGeometry args={[0.84, 8.7]} />
          <meshStandardMaterial color={index % 2 ? "#159554" : "#0f7846"} />
        </mesh>
      ))}
      <PitchMarkings />
      {[0, 1, 2].map((tier) => (
        <mesh key={tier} rotation={[-Math.PI / 2, 0, 0]} position={[0, 1.2 + tier * 2.2, 0]} scale={[1.25, 0.9, 1]}>
          <ringGeometry args={[11 + tier * 1.4, 13.2 + tier * 1.4, 128, 1]} />
          <meshStandardMaterial color={tier === 1 ? "#126e75" : "#0c5664"} roughness={0.8} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {[[-17, 0, -12], [17, 0, -12], [-17, 0, 12], [17, 0, 12]].map(([x, , z], index) => (
        <group key={index} position={[x, 0, z]}>
          <mesh position={[0, 9, 0]}>
            <cylinderGeometry args={[0.12, 0.2, 18, 8]} />
            <meshStandardMaterial color="#647b8e" metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh position={[0, 18.2, 0]}>
            <boxGeometry args={[1.8, 0.42, 0.3]} />
            <meshStandardMaterial color="#fef3c7" emissive="#fbbf24" emissiveIntensity={3} />
          </mesh>
          <pointLight position={[0, 17, 0]} color="#c9f7ff" intensity={55} distance={28} />
        </group>
      ))}
      <mesh position={[0, 0.15, 0]}>
        <torusGeometry args={[20, 0.16, 8, 120]} />
        <meshStandardMaterial color="#19d7c4" emissive="#13b8a6" emissiveIntensity={0.9} />
      </mesh>
    </group>
  );
}

function PitchMarkings() {
  return (
    <group position={[0, -0.08, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.35, 1.43, 64]} /><meshBasicMaterial color="#d7f4e6" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.08, 0.12, 24]} /><meshBasicMaterial color="#e5fff3" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}><planeGeometry args={[0.035, 9]} /><meshBasicMaterial color="#d7f4e6" /></mesh>
      {[-1, 1].map((direction) => (
        <group key={direction} position={[direction * 6.1, 0, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[2.8, 5.2]} /><meshBasicMaterial color="#d7f4e6" wireframe /></mesh>
          <mesh position={[0, 0.4, direction * -4.7]}><boxGeometry args={[2.1, 0.8, 0.15]} /><meshStandardMaterial color="#f2f7f4" metalness={0.35} /></mesh>
        </group>
      ))}
    </group>
  );
}

function AuditoriumScene() {
  return (
    <group>
      <mesh position={[0, 1.2, -14]}><boxGeometry args={[18, 8, 0.6]} /><meshStandardMaterial color="#0c2839" emissive="#0b6e78" emissiveIntensity={0.75} /></mesh>
      <mesh position={[0, 0.25, -9]}><boxGeometry args={[18, 0.5, 7]} /><meshStandardMaterial color="#a46b35" roughness={0.65} /></mesh>
      <mesh position={[0, -0.1, -8.8]}><boxGeometry args={[16, 0.18, 5.5]} /><meshStandardMaterial color="#c48746" roughness={0.8} /></mesh>
      {Array.from({ length: 8 }, (_, row) => (
        <group key={row} position={[0, 0.5 + row * 0.62, 1 + row * 1.45]}>
          <mesh position={[0, -0.22, 0]}><boxGeometry args={[24, 0.22, 1]} /><meshStandardMaterial color="#172c3d" /></mesh>
          {Array.from({ length: 19 }, (_, seat) => (
            <mesh key={seat} position={[-10.8 + seat * 1.2, 0, 0]}>
              <boxGeometry args={[0.78, 0.6, 0.74]} />
              <meshStandardMaterial color={seat % 4 === 0 ? "#1b7d81" : "#17646d"} roughness={0.72} />
            </mesh>
          ))}
        </group>
      ))}
      {Array.from({ length: 9 }, (_, light) => (
        <pointLight key={light} position={[-10 + light * 2.5, 8, -8]} color="#f9bf72" intensity={8} distance={25} />
      ))}
      <mesh position={[0, 6, 0]}><boxGeometry args={[26, 0.4, 34]} /><meshStandardMaterial color="#0a1b29" /></mesh>
    </group>
  );
}

function TheatreScene() {
  return (
    <group>
      <mesh position={[0, 2, -11]}><boxGeometry args={[15, 8, 0.6]} /><meshStandardMaterial color="#2d0d1f" roughness={0.8} /></mesh>
      <mesh position={[0, 1.2, -10.5]}><boxGeometry args={[12.8, 5.8, 0.2]} /><meshStandardMaterial color="#e7a443" emissive="#9b3c1c" emissiveIntensity={0.3} /></mesh>
      <mesh position={[0, -0.2, -8]}><boxGeometry args={[18, 0.55, 7]} /><meshStandardMaterial color="#3f1e20" roughness={0.5} /></mesh>
      {[-7, 7].map((x) => (
        <mesh key={x} position={[x, 2, -9.5]}><boxGeometry args={[1.8, 9, 1.4]} /><meshStandardMaterial color="#751d35" roughness={0.75} /></mesh>
      ))}
      {[0, 1, 2].map((tier) => (
        <mesh key={tier} rotation={[-Math.PI / 2, 0, 0]} position={[0, 1 + tier * 1.9, 0]} scale={[0.92, 0.62, 1]}>
          <ringGeometry args={[7 + tier * 1.25, 9 + tier * 1.25, 96, 1, Math.PI * 0.12, Math.PI * 0.76]} />
          <meshStandardMaterial color={tier === 1 ? "#75213d" : "#4d1932"} side={THREE.DoubleSide} roughness={0.7} />
        </mesh>
      ))}
      {[-5, 0, 5].map((x) => <spotLight key={x} position={[x, 10, -8]} angle={0.35} penumbra={0.55} intensity={35} color="#ffd58b" distance={28} />)}
      <mesh position={[0, 7, 0]}><boxGeometry args={[22, 0.4, 30]} /><meshStandardMaterial color="#251626" /></mesh>
    </group>
  );
}

function InteractiveSections({ venueType, sections, selectedSectionId, onSelectSection }: VenueCanvasProps) {
  const positions = useSectionLayout(sections.map((section) => ({ id: section.id, name: section.name, order: section.order })), venueType);
  const arc = (Math.PI * 2) / Math.max(positions.length, 1) - 0.035;
  if (venueType === "AUDITORIUM") {
    return <group>{positions.map((section, index) => (
      <mesh key={section.id} position={section.position} onClick={(event) => { event.stopPropagation(); onSelectSection?.(section.id); }} onPointerOver={() => { document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = "auto"; }}>
        <boxGeometry args={[4.6, 0.18, 1.2]} /><meshStandardMaterial color={section.id === selectedSectionId ? "#fbbf24" : index % 2 ? "#22c5b6" : "#147d82"} emissive={section.id === selectedSectionId ? "#f59e0b" : "#0c7777"} emissiveIntensity={section.id === selectedSectionId ? 0.9 : 0.2} />
      </mesh>
    ))}</group>;
  }
  return <group>{positions.map((section, index) => {
    const start = index * arc + 0.018;
    const inner = venueType === "STADIUM" ? 11 + ((index % 3) * 1.2) : 7.5 + ((index % 2) * 1.1);
    return <mesh key={section.id} rotation={[-Math.PI / 2, 0, 0]} position={[0, 2.1 + (index % 3) * 1.65, 0]} scale={[1.25, 0.9, 1]} onClick={(event) => { event.stopPropagation(); onSelectSection?.(section.id); }} onPointerOver={() => { document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = "auto"; }}>
      <ringGeometry args={[inner, inner + 2.05, 40, 1, start, arc]} />
      <meshStandardMaterial color={section.id === selectedSectionId ? "#fbbf24" : index % 2 ? "#168d91" : "#126a7b"} emissive={section.id === selectedSectionId ? "#c98212" : "#063b54"} emissiveIntensity={section.id === selectedSectionId ? 0.7 : 0.25} roughness={0.52} side={THREE.DoubleSide} />
    </mesh>;
  })}</group>;
}

function SeatInstances({ seats = [], selectedSeatIds = [], focusedSeatId, onToggleSeat, onFocusSeat }: VenueCanvasProps) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const dummies = useRef(seats.map(() => new THREE.Object3D()));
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
      const color = active ? "#fbbf24" : seat.status === "SOLD" ? "#3b4652" : seat.status === "HELD" && !seat.heldByMe ? "#607084" : "#2dd4bf";
      instance.setColorAt(index, new THREE.Color(focused && seat.status === "AVAILABLE" ? "#8ffff0" : color));
    });
    instance.instanceMatrix.needsUpdate = true;
    if (instance.instanceColor) instance.instanceColor.needsUpdate = true;
  }, [seats, selectedSeatIds, focusedSeatId, hoveredId]);
  return <instancedMesh ref={mesh} args={[undefined, undefined, seats.length]} castShadow receiveShadow onPointerMove={(event) => { if (event.instanceId !== undefined) setHoveredId(seats[event.instanceId]?.eventSeatId ?? null); }} onPointerOut={() => setHoveredId(null)} onClick={(event) => {
    event.stopPropagation();
    const seat = event.instanceId === undefined ? undefined : seats[event.instanceId];
    if (seat) { onFocusSeat?.(seat); onToggleSeat?.(seat); }
  }} onDoubleClick={(event) => {
    event.stopPropagation();
    const seat = event.instanceId === undefined ? undefined : seats[event.instanceId];
    if (seat) onFocusSeat?.(seat);
  }}>
    <boxGeometry args={[0.52, 0.35, 0.48]} />
    <meshStandardMaterial roughness={0.38} metalness={0.15} />
  </instancedMesh>;
}

function CameraRig({ viewLevel = "OVERVIEW", sections, selectedSectionId, focusedSeatId, seats }: CameraRigProps) {
  const { camera } = useThree();
  const controls = useRef<OrbitControlsImpl>(null);
  const resumeRotate = useRef<number | null>(null);
  const [autoRotate, setAutoRotate] = useState(viewLevel === "OVERVIEW");
  const desiredPosition = useRef(new THREE.Vector3(0, 19, 27));
  const desiredTarget = useRef(new THREE.Vector3(0, 0, 0));
  useEffect(() => {
    setAutoRotate(viewLevel === "OVERVIEW");
    if (resumeRotate.current !== null) window.clearTimeout(resumeRotate.current);
    return () => {
      if (resumeRotate.current !== null) window.clearTimeout(resumeRotate.current);
    };
  }, [viewLevel]);
  useEffect(() => {
    if (viewLevel === "OVERVIEW") {
      desiredPosition.current.set(0, 19, 27);
      desiredTarget.current.set(0, 0, 0);
    } else if (viewLevel === "SECTION") {
      const section = sections.find((item) => item.id === selectedSectionId);
      const position = section?.cameraPosition as { x?: number; y?: number; z?: number } | undefined;
      const target = section?.cameraTarget as { x?: number; y?: number; z?: number } | undefined;
      desiredPosition.current.set(position?.x ?? 0, position?.y ?? 11, position?.z ?? 18);
      desiredTarget.current.set(target?.x ?? 0, target?.y ?? 2, target?.z ?? 0);
    } else {
      const seat = seats.find((item) => item.eventSeatId === focusedSeatId);
      desiredPosition.current.set(seat?.posX ?? 0, (seat?.posY ?? 0) + 1.6, (seat?.posZ ?? 9) + 1.2);
      desiredTarget.current.set(seat?.posX ?? 0, (seat?.posY ?? 0) + 1.5, (seat?.posZ ?? 9) - 3);
    }
  }, [viewLevel, sections, selectedSectionId, focusedSeatId, seats]);
  useFrame((_state, delta) => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const alpha = reduced ? 1 : 1 - Math.exp(-delta * 2.4);
    camera.position.lerp(desiredPosition.current, alpha);
    if (controls.current) {
      controls.current.target.lerp(desiredTarget.current, alpha);
      controls.current.update();
    }
  });
  return <OrbitControls ref={controls} enablePan={false} enableDamping dampingFactor={0.08} minDistance={7} maxDistance={48} maxPolarAngle={Math.PI * 0.49} autoRotate={autoRotate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches} autoRotateSpeed={0.28} onStart={() => { setAutoRotate(false); if (resumeRotate.current !== null) window.clearTimeout(resumeRotate.current); }} onEnd={() => { if (viewLevel === "OVERVIEW") resumeRotate.current = window.setTimeout(() => setAutoRotate(true), 4500); }} />;
}

function FallbackVenueMap({ sections, seats, selectedSeatIds = [], selectedSectionId, onSelectSection, onToggleSeat }: FallbackVenueProps) {
  return <div className="flex min-h-[360px] flex-col items-center justify-center gap-5 rounded-3xl border border-white/10 bg-navy-900 p-6" role="region" aria-label="2D venue map">
    <svg viewBox="0 0 640 340" className="w-full max-w-3xl" role="img" aria-label="Venue section map">
      <ellipse cx="320" cy="180" rx="265" ry="135" fill="#102238" stroke="#2dd4bf" strokeWidth="3" />
      <ellipse cx="320" cy="180" rx="135" ry="58" fill="#147b51" stroke="#4ade80" strokeWidth="2" />
      <text x="320" y="185" fill="white" textAnchor="middle" fontSize="18">VENUE FLOOR</text>
      {sections.map((section, index) => {
        const angle = (index / Math.max(sections.length, 1)) * Math.PI * 2 - Math.PI / 2;
        const x = 320 + Math.cos(angle) * 198;
        const y = 180 + Math.sin(angle) * 92;
        return <g key={section.id} role="button" tabIndex={0} aria-label={`Select section ${section.name}`} onClick={() => onSelectSection?.(section.id)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") onSelectSection?.(section.id); }} className="cursor-pointer">
          <circle cx={x} cy={y} r="24" fill={section.id === selectedSectionId ? "#fbbf24" : "#168d91"} stroke="#d9fffa" strokeWidth="2" />
          <text x={x} y={y + 5} fill="#06111d" textAnchor="middle" fontSize="12" fontWeight="700">{section.name.slice(0, 5)}</text>
        </g>;
      })}
    </svg>
    {seats.length > 0 && <div className="flex max-h-44 flex-wrap justify-center gap-2 overflow-y-auto" aria-label="Seats">
      {seats.map((seat) => <button key={seat.eventSeatId} type="button" disabled={seat.status !== "AVAILABLE" && !seat.heldByMe} aria-pressed={selectedSeatIds.includes(seat.eventSeatId)} onClick={() => onToggleSeat?.(seat)} className={`rounded-md border px-2 py-1 text-xs ${selectedSeatIds.includes(seat.eventSeatId) ? "border-amber-300 bg-amber-400 text-navy-950" : "border-teal-300/30 bg-teal-400/10 text-teal-100"}`}>
        {seat.rowLabel}{seat.seatNumber}
      </button>)}
    </div>}
  </div>;
}

