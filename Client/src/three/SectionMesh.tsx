import { Html } from "@react-three/drei";
import { useState } from "react";
import * as THREE from "three";

import { formatMoney } from "../lib/format";
import type { VenueType } from "./venueSceneRegistry";
import type { SectionPosition } from "./hooks/useSectionLayout";
import type { VenueSection } from "./types";

export function SectionMesh({
  venueType,
  sections,
  layout,
  selectedSectionId,
  onSelectSection,
}: {
  venueType: VenueType;
  sections: VenueSection[];
  layout: SectionPosition[];
  selectedSectionId?: string | null;
  onSelectSection?(sectionId: string): void;
}) {
  const arc = (Math.PI * 2) / Math.max(layout.length, 1) - 0.035;

  if (venueType === "AUDITORIUM") {
    return (
      <group>
        {layout.map((section, index) => (
          <SectionBlock
            key={section.id}
            section={sections.find((item) => item.id === section.id)}
            selected={section.id === selectedSectionId}
            position={section.position}
            index={index}
            onSelect={() => onSelectSection?.(section.id)}
          />
        ))}
      </group>
    );
  }

  return (
    <group>
      {layout.map((section, index) => {
        const start = index * arc + 0.018;
        const inner = venueType === "STADIUM" ? 11 + (index % 3) * 1.2 : 7.5 + (index % 2) * 1.1;
        const selected = section.id === selectedSectionId;
        return (
          <mesh
            key={section.id}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 2.1 + (index % 3) * 1.65, 0]}
            scale={[1.25, 0.9, 1]}
            onClick={(event) => {
              event.stopPropagation();
              onSelectSection?.(section.id);
            }}
            onPointerOver={() => {
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              document.body.style.cursor = "auto";
            }}
          >
            <ringGeometry args={[inner, inner + 2.05, 40, 1, start, arc]} />
            <meshStandardMaterial
              color={selected ? "#fbbf24" : index % 2 ? "#168d91" : "#126a7b"}
              emissive={selected ? "#c98212" : "#063b54"}
              emissiveIntensity={selected ? 0.7 : 0.25}
              roughness={0.52}
              side={THREE.DoubleSide}
            />
          </mesh>
        );
      })}
    </group>
  );
}

function SectionBlock({
  section,
  selected,
  position,
  index,
  onSelect,
}: {
  section?: VenueSection;
  selected: boolean;
  position: [number, number, number];
  index: number;
  onSelect(): void;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <group position={position}>
      <mesh
        position={[0, hovered ? 0.12 : 0, 0]}
        onClick={(event) => {
          event.stopPropagation();
          onSelect();
        }}
        onPointerOver={() => {
          setHovered(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = "auto";
        }}
      >
        <boxGeometry args={[4.6, 0.18, 1.2]} />
        <meshStandardMaterial
          color={selected ? "#fbbf24" : index % 2 ? "#22c5b6" : "#147d82"}
          emissive={selected ? "#f59e0b" : "#0c7777"}
          emissiveIntensity={selected ? 0.9 : hovered ? 0.45 : 0.2}
        />
      </mesh>
      {section && (
        <Html position={[0, 0.8, 0]} center distanceFactor={18}>
          <div className="rounded-md bg-navy-950/80 px-2 py-1 text-[10px] text-white">
            {section.name}
            <span className="ml-1 text-amber-200">from {formatMoney(section.priceFrom)}</span>
          </div>
        </Html>
      )}
    </group>
  );
}
