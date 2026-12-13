import { usePrefersReducedMotion } from "../../lib/gsap";
import { FloodlightTower, StarDome } from "../venueParts";
import { SectionStands } from "../SectionStands";
import type { VenueSceneProps } from "../venueSceneRegistry";

/** A neutral arena floor surrounded by a continuous oval seating bowl. */
export function StadiumScene({
  sections,
  mode,
  selectedSectionId,
  onSelectSection,
  showLabels,
}: VenueSceneProps) {
  const reducedMotion = usePrefersReducedMotion();

  return (
    <group>
      <color attach="background" args={["#121820"]} />
      <fogExp2 attach="fog" args={["#121820", 0.0075]} />
      {!reducedMotion && <StarDome />}
      <ambientLight intensity={0.58} color="#d5d8dc" />
      <hemisphereLight intensity={0.34} color="#c5d2df" groundColor="#302d29" />
      <directionalLight position={[18, 32, 12]} intensity={1.05} color="#f2f3f4" />
      <pointLight position={[-26, 20, -22]} intensity={135} distance={90} color="#f5f7fa" />
      <pointLight position={[26, 20, -22]} intensity={135} distance={90} color="#f5f7fa" />
      <pointLight position={[-26, 20, 22]} intensity={135} distance={90} color="#f5f7fa" />
      <pointLight position={[26, 20, 22]} intensity={135} distance={90} color="#f5f7fa" />

      <mesh rotation-x={-Math.PI / 2} position={[0, -0.02, 0]} receiveShadow>
        <circleGeometry args={[43, 64]} />
        <meshStandardMaterial color="#252a2f" roughness={0.96} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, 0]} receiveShadow>
        <circleGeometry args={[21, 64]} />
        <meshStandardMaterial color="#6a6257" roughness={0.9} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.045, 0]}>
        <ringGeometry args={[20.8, 21.15, 64]} />
        <meshStandardMaterial color="#a99a85" roughness={0.8} />
      </mesh>

      <mesh position={[0, 21, 0]} scale={[1.08, 0.78, 1]}>
        <torusGeometry args={[36, 0.52, 8, 80]} />
        <meshStandardMaterial color="#32383e" metalness={0.36} roughness={0.7} />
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
