import { useEffect, useMemo } from "react";
import * as THREE from "three";

import { usePrefersReducedMotion } from "../../lib/gsap";
import { makePitchTexture, FloodlightTower, StarDome } from "../venueParts";
import { SectionStands } from "../SectionStands";
import type { VenueSceneProps } from "../venueSceneRegistry";

const PITCH_WIDTH = 30;
const PITCH_DEPTH = 18;

/**
 * Night-time stadium: striped green pitch with markings, an oval two-tier bowl
 * built from the API sections, glowing floodlight towers, stars and light fog.
 */
export function StadiumScene({
  sections,
  mode,
  selectedSectionId,
  onSelectSection,
  showLabels,
}: VenueSceneProps) {
  const reducedMotion = usePrefersReducedMotion();
  const pitchTexture = useMemo(() => makePitchTexture(13), []);

  useEffect(() => {
    return () => pitchTexture.dispose();
  }, [pitchTexture]);

  return (
    <group>
      <color attach="background" args={["#050d1a"]} />
      <fogExp2 attach="fog" args={["#07111f", 0.0075]} />
      {!reducedMotion && <StarDome />}
      <ambientLight intensity={0.42} color="#8fb4de" />
      <hemisphereLight intensity={0.3} color="#20364f" groundColor="#0a1220" />
      <directionalLight
        position={[18, 32, 12]}
        intensity={1.15}
        color="#dcebff"
      />
      <pointLight position={[-26, 20, -22]} intensity={140} distance={90} color="#eaf4ff" />
      <pointLight position={[26, 20, -22]} intensity={140} distance={90} color="#eaf4ff" />
      <pointLight position={[-26, 20, 22]} intensity={140} distance={90} color="#eaf4ff" />
      <pointLight position={[26, 20, 22]} intensity={140} distance={90} color="#eaf4ff" />

      {/* Surround apron */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 0]} receiveShadow>
        <circleGeometry args={[42, 56]} />
        <meshStandardMaterial color="#0d1b2e" roughness={1} />
      </mesh>
      {/* Striped pitch */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.05, 0]} receiveShadow>
        <planeGeometry args={[PITCH_WIDTH, PITCH_DEPTH]} />
        <meshStandardMaterial map={pitchTexture} roughness={0.95} />
      </mesh>
      {/* Pitch edge glow */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.04, 0]}>
        <ringGeometry args={[22.4, 23.2, 64]} />
        <meshStandardMaterial color="#134e4a" emissive="#2dd4bf" emissiveIntensity={0.22} roughness={1} />
      </mesh>

      <FloodlightTower position={[-31, 0, -26]} rotationY={Math.PI / 4} height={20} />
      <FloodlightTower position={[31, 0, -26]} rotationY={-Math.PI / 4} height={20} />
      <FloodlightTower position={[-31, 0, 26]} rotationY={-Math.PI / 4} height={20} />
      <FloodlightTower position={[31, 0, 26]} rotationY={Math.PI / 4} height={20} />

      <SectionStands
        sections={sections}
        venueType="STADIUM"
        mode={mode}
        selectedSectionId={selectedSectionId}
        onSelectSection={onSelectSection}
        interactive
        showLabels={showLabels}
      />
    </group>
  );
}

export const STADIUM_PITCH_OUTLINE = new THREE.Box2(
  new THREE.Vector2(-PITCH_WIDTH / 2, -PITCH_DEPTH / 2),
  new THREE.Vector2(PITCH_WIDTH / 2, PITCH_DEPTH / 2),
);
