import { useEffect, useMemo } from "react";

import { makeScreenTexture } from "../venueParts";
import { useQualityStore } from "../hooks/useAdaptiveQuality";
import { SectionStands } from "../SectionStands";
import type { VenueSceneProps } from "../venueSceneRegistry";
import { AuditoriumHall } from "./AuditoriumHall";

/** Auditorium shell and contents share one interior coordinate system. */
export function AuditoriumScene({
  sections,
  mode,
  selectedSectionId,
  onSelectSection,
  showLabels,
}: VenueSceneProps) {
  const qualityTier = useQualityStore((state) => state.tier);
  const screenTexture = useMemo(
    () => makeScreenTexture("VENUX FORUM", "Ideas, in one room"),
    [],
  );

  useEffect(() => () => screenTexture.dispose(), [screenTexture]);

  return (
    <group>
      <color attach="background" args={["#0d1520"]} />
      <fogExp2 attach="fog" args={["#111b27", qualityTier >= 2 ? 0.004 : 0.002]} />
      <AuditoriumHall qualityTier={qualityTier} />

      {/* Stage and seating are refined in the following auditorium steps. */}
      <spotLight
        position={[0, 12, -18]}
        angle={0.54}
        penumbra={0.72}
        intensity={qualityTier >= 2 ? 120 : 70}
        distance={38}
        color="#f5e3bd"
        target-position={[0, 1, -8]}
      />
      <mesh position={[0, 0.6, -12]} receiveShadow castShadow={qualityTier >= 2}>
        <boxGeometry args={[13, 1.2, 5.5]} />
        <meshStandardMaterial color="#202a35" roughness={0.84} flatShading />
      </mesh>
      <mesh position={[0, 5.2, -14.8]}>
        <planeGeometry args={[15, 6.4]} />
        <meshBasicMaterial map={screenTexture} toneMapped={false} />
      </mesh>
      <mesh position={[0, 5.2, -15.15]}>
        <planeGeometry args={[15.7, 7.1]} />
        <meshStandardMaterial color="#101722" roughness={0.86} />
      </mesh>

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
