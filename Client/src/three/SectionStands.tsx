import { useMemo, useState } from "react";

import type { EventSection, VenueType } from "../features/events/types";
import { useVenueLayout } from "./hooks/useSectionLayout";
import { SectionMesh } from "./SectionMesh";

export interface SectionStandsProps {
  sections: EventSection[];
  venueType: VenueType;
  mode: "backdrop" | "picker";
  selectedSectionId: string | null;
  soldOutSectionIds?: Set<string>;
  interactive: boolean;
  showLabels: boolean;
  surfaceOpacity?: number;
  onSelectSection: (sectionId: string) => void;
}

/** Renders every section stand; hover state is local, selection comes from props. */
export function SectionStands({
  sections,
  venueType,
  mode,
  selectedSectionId,
  soldOutSectionIds = new Set<string>(),
  interactive,
  showLabels,
  surfaceOpacity = 1,
  onSelectSection,
}: SectionStandsProps) {
  const layout = useVenueLayout(sections, venueType);
  const [hoveredSectionId, setHoveredSectionId] = useState<string | null>(null);

  const meshes = useMemo(
    () =>
      sections
        .slice()
        .sort((a, b) => a.order - b.order)
        .map((section) => {
          const geometry = layout.sections.get(section.id);
          if (!geometry) return null;
          const state = soldOutSectionIds.has(section.id)
            ? "soldOut"
            : selectedSectionId === section.id
              ? "selected"
              : hoveredSectionId === section.id && interactive
                ? "hover"
                : "idle";
          return (
            <SectionMesh
              key={section.id}
              section={section}
              geometry={geometry}
              state={state}
              interactive={interactive && mode === "picker"}
              showLabel={showLabels}
              surfaceOpacity={surfaceOpacity}
              onSelect={onSelectSection}
              onHover={setHoveredSectionId}
            />
          );
        }),
    [sections, layout, soldOutSectionIds, selectedSectionId, hoveredSectionId, interactive, mode, showLabels, surfaceOpacity, onSelectSection],
  );

  return <group>{meshes}</group>;
}
