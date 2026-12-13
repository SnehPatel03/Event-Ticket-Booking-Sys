import { useState } from "react";
import { Html } from "@react-three/drei";

import { formatCurrency } from "../../lib/format";
import { useQualityStore } from "../hooks/useAdaptiveQuality";
import { useVenueLayout } from "../hooks/useSectionLayout";
import type { EventSection } from "../../features/events/types";
import { venueScaleOf } from "../../lib/venueGeometry";
import type { VenueSceneProps } from "../venueSceneRegistry";
import { AuditoriumHall } from "./AuditoriumHall";
import { AuditoriumSeating } from "./AuditoriumSeating";
import { AuditoriumStage } from "./AuditoriumStage";

function SectionLabel({
  section,
  position,
  selected,
  hovered,
  onSelect,
  onHover,
}: {
  section: EventSection;
  position: [number, number, number];
  selected: boolean;
  hovered: boolean;
  onSelect(): void;
  onHover(value: boolean): void;
}) {
  const active = selected || hovered;
  return (
    <Html position={position} center occlude zIndexRange={[10, 0]}>
      <button
        type="button"
        onClick={(event) => { event.stopPropagation(); onSelect(); }}
        onPointerEnter={() => onHover(true)}
        onPointerLeave={() => onHover(false)}
        className={`min-w-[112px] border-[3px] border-ink px-2 py-1.5 text-left text-ink shadow-brutal transition-all ${
          active ? "-translate-y-1 bg-primary" : "bg-white"
        }`}
      >
        <span className="block max-w-[150px] truncate text-xs font-black leading-tight">{section.name}</span>
        <span className="mt-0.5 block whitespace-nowrap font-mono text-[9px] font-bold uppercase tracking-wide">
          from {formatCurrency(section.priceFrom)}
        </span>
      </button>
    </Html>
  );
}

/** Auditorium shell and contents share one interior coordinate system. */
export function AuditoriumScene({
  sections,
  mode,
  selectedSectionId,
  onSelectSection,
  showLabels,
}: VenueSceneProps) {
  const qualityTier = useQualityStore((state) => state.tier);
  const [hoveredSectionId, setHoveredSectionId] = useState<string | null>(null);
  const layout = useVenueLayout(sections, "AUDITORIUM");
  const venueScale = venueScaleOf(sections);

  return (
    <group scale={[venueScale, 1, venueScale]}>
      <color attach="background" args={["#0d1520"]} />
      {qualityTier >= 2 && <fogExp2 attach="fog" args={["#111b27", 0.0015]} />}
      <AuditoriumHall qualityTier={qualityTier} />
      <AuditoriumStage qualityTier={qualityTier} />

      <AuditoriumSeating
        sections={sections}
        mode={mode}
        selectedSectionId={selectedSectionId}
        onSelectSection={onSelectSection}
        qualityTier={qualityTier}
        layout={layout}
        hoveredSectionId={hoveredSectionId}
        onHoverSection={setHoveredSectionId}
      />
      {showLabels && sections.map((section) => {
        const geometry = layout.sections.get(section.id);
        if (!geometry) return null;
        const position = geometry.labelPosition;
        return (
          <SectionLabel
            key={`section-label-${section.id}`}
            section={section}
            position={[position.x, position.y + (selectedSectionId === section.id || hoveredSectionId === section.id ? 0.35 : 0), position.z]}
            selected={selectedSectionId === section.id}
            hovered={hoveredSectionId === section.id}
            onSelect={() => onSelectSection(section.id)}
            onHover={(hovered) => setHoveredSectionId(hovered ? section.id : null)}
          />
        );
      })}
    </group>
  );
}
