import { SectionStands } from "../SectionStands";
import type { VenueSceneProps } from "../venueSceneRegistry";

const CURTAIN_RED = "#7a1f2b";
const CURTAIN_RED_DEEP = "#5d1721";
const GOLD = "#c9a227";

/**
 * Theatre: proscenium arch with red curtains, wooden stage, stalls + balcony
 * tiers and side boxes, all in warm lighting.
 */
export function TheatreScene({
  sections,
  mode,
  selectedSectionId,
  onSelectSection,
  showLabels,
}: VenueSceneProps) {
  return (
    <group>
      <color attach="background" args={["#0b0705"]} />
      <fogExp2 attach="fog" args={["#120a06", 0.02]} />
      <ambientLight intensity={0.34} color="#e8c9a0" />
      <spotLight
        position={[0, 9.5, -2]}
        angle={0.62}
        penumbra={0.85}
        intensity={200}
        distance={38}
        color="#ffd9a0"
        target-position={[0, 0.5, -9]}
      />
      <pointLight position={[-5, 4, -8.5]} intensity={26} distance={16} color="#ffca7a" />
      <pointLight position={[5, 4, -8.5]} intensity={26} distance={16} color="#ffca7a" />

      {/* Wooden stage */}
      <mesh position={[0, 0.45, -9]} receiveShadow>
        <boxGeometry args={[12, 0.9, 5]} />
        <meshStandardMaterial color="#6d4426" roughness={0.85} />
      </mesh>

      {/* Proscenium arch */}
      <mesh position={[-5.9, 4.2, -9.6]}>
        <boxGeometry args={[1.1, 8.4, 0.8]} />
        <meshStandardMaterial color="#2a1a10" roughness={0.9} />
      </mesh>
      <mesh position={[5.9, 4.2, -9.6]}>
        <boxGeometry args={[1.1, 8.4, 0.8]} />
        <meshStandardMaterial color="#2a1a10" roughness={0.9} />
      </mesh>
      <mesh position={[0, 8.1, -9.6]}>
        <boxGeometry args={[12.9, 1, 0.8]} />
        <meshStandardMaterial color="#2a1a10" roughness={0.9} />
      </mesh>
      {/* Gold trim */}
      <mesh position={[-5.3, 4.2, -9.15]}>
        <boxGeometry args={[0.16, 8.4, 0.1]} />
        <meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={0.45} metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh position={[5.3, 4.2, -9.15]}>
        <boxGeometry args={[0.16, 8.4, 0.1]} />
        <meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={0.45} metalness={0.7} roughness={0.35} />
      </mesh>

      {/* Curtains */}
      <mesh position={[-3.1, 3.6, -9.2]}>
        <boxGeometry args={[4.2, 7, 0.45]} />
        <meshStandardMaterial color={CURTAIN_RED} roughness={1} />
      </mesh>
      <mesh position={[3.1, 3.6, -9.2]}>
        <boxGeometry args={[4.2, 7, 0.45]} />
        <meshStandardMaterial color={CURTAIN_RED} roughness={1} />
      </mesh>
      {/* Valance */}
      <mesh position={[0, 7.3, -9.15]}>
        <boxGeometry args={[10.6, 1.5, 0.5]} />
        <meshStandardMaterial color={CURTAIN_RED_DEEP} roughness={1} />
      </mesh>
      <mesh position={[0, 6.5, -8.95]}>
        <boxGeometry args={[10.6, 0.14, 0.12]} />
        <meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={0.5} metalness={0.7} roughness={0.3} />
      </mesh>

      {/* Carpeted stalls floor */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, 2]}>
        <planeGeometry args={[30, 26]} />
        <meshStandardMaterial color="#241016" roughness={1} />
      </mesh>

      {/* Ornamental side walls */}
      <mesh position={[-13.5, 4, 0]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[24, 9]} />
        <meshStandardMaterial color="#1d1009" roughness={1} />
      </mesh>
      <mesh position={[13.5, 4, 0]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[24, 9]} />
        <meshStandardMaterial color="#1d1009" roughness={1} />
      </mesh>
      {/* Wall sconces */}
      {[-6, -2, 2, 6].map((z) => (
        <group key={z}>
          <mesh position={[-13.2, 4.4, z]} rotation-y={Math.PI / 2}>
            <circleGeometry args={[0.28, 12]} />
            <meshBasicMaterial color="#ffd9a0" />
          </mesh>
          <mesh position={[13.2, 4.4, z]} rotation-y={-Math.PI / 2}>
            <circleGeometry args={[0.28, 12]} />
            <meshBasicMaterial color="#ffd9a0" />
          </mesh>
        </group>
      ))}

      <SectionStands
        sections={sections}
        venueType="THEATRE"
        mode={mode}
        selectedSectionId={selectedSectionId}
        onSelectSection={onSelectSection}
        interactive
        showLabels={showLabels}
      />
    </group>
  );
}
