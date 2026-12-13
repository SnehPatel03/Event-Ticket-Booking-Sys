import { useQualityStore } from "../hooks/useAdaptiveQuality";
import { SectionStands } from "../SectionStands";
import type { VenueSceneProps } from "../venueSceneRegistry";
import { AuditoriumHall } from "./AuditoriumHall";
import { AuditoriumStage } from "./AuditoriumStage";

/** Auditorium shell and contents share one interior coordinate system. */
export function AuditoriumScene({
  sections,
  mode,
  selectedSectionId,
  onSelectSection,
  showLabels,
}: VenueSceneProps) {
  const qualityTier = useQualityStore((state) => state.tier);

  return (
    <group>
      <color attach="background" args={["#0d1520"]} />
      <fogExp2 attach="fog" args={["#111b27", qualityTier >= 2 ? 0.004 : 0.002]} />
      <AuditoriumHall qualityTier={qualityTier} />
      <AuditoriumStage qualityTier={qualityTier} />

      <SectionStands
        sections={sections}
        venueType="AUDITORIUM"
        mode={mode}
        selectedSectionId={selectedSectionId}
        onSelectSection={onSelectSection}
        interactive
        showLabels={showLabels}
      />
    </group>
  );
}
