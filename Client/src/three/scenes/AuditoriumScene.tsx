import { useQualityStore } from "../hooks/useAdaptiveQuality";
import type { VenueSceneProps } from "../venueSceneRegistry";
import { AuditoriumHall } from "./AuditoriumHall";
import { AuditoriumSeating } from "./AuditoriumSeating";
import { AuditoriumStage } from "./AuditoriumStage";

/** Auditorium shell and contents share one interior coordinate system. */
export function AuditoriumScene({
  sections,
  mode,
  selectedSectionId,
  onSelectSection,
}: VenueSceneProps) {
  const qualityTier = useQualityStore((state) => state.tier);

  return (
    <group>
      <color attach="background" args={["#0d1520"]} />
      <fogExp2 attach="fog" args={["#111b27", qualityTier >= 2 ? 0.004 : 0.002]} />
      <AuditoriumHall qualityTier={qualityTier} />
      <AuditoriumStage qualityTier={qualityTier} />

      <AuditoriumSeating
        sections={sections}
        mode={mode}
        selectedSectionId={selectedSectionId}
        onSelectSection={onSelectSection}
        qualityTier={qualityTier}
      />
    </group>
  );
}
