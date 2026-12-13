import { SectionStands } from "../SectionStands";
import { useVenueLayout } from "../hooks/useSectionLayout";
import { venueScaleOf } from "../../lib/venueGeometry";
import type { VenueSceneProps } from "../venueSceneRegistry";
import { TheatreSeatBlocks } from "./TheatreSeatBlocks";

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
  const venueScale = venueScaleOf(sections);
  const layout = useVenueLayout(sections, "THEATRE");
  return (
    <>
      <color attach="background" args={["#100d13"]} />
      <fogExp2 attach="fog" args={["#120a06", 0.012]} />
      <group scale={[venueScale, 1, venueScale]}>
      <hemisphereLight intensity={0.68} color="#e8d4bc" groundColor="#17151b" />
      <ambientLight intensity={0.34} color="#e8c9a0" />
      <directionalLight position={[0, 16, 16]} intensity={1.15} color="#d8e4ef" />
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

      {/* Curtains with shallow vertical folds */}
      <mesh position={[-3.1, 3.6, -9.2]}>
        <boxGeometry args={[4.2, 7, 0.45]} />
        <meshStandardMaterial color={CURTAIN_RED} roughness={1} />
      </mesh>
      <mesh position={[3.1, 3.6, -9.2]}>
        <boxGeometry args={[4.2, 7, 0.45]} />
        <meshStandardMaterial color={CURTAIN_RED} roughness={1} />
      </mesh>
      {[-4.8, -4.1, -3.4, -2.7, -2, -1.3, 1.3, 2, 2.7, 3.4, 4.1, 4.8].map((x, index) => (
        <mesh key={`curtain-fold-${index}`} position={[x, 3.6, -8.92]}>
          <boxGeometry args={[0.14, 6.8, 0.28]} />
          <meshStandardMaterial color={index % 2 ? CURTAIN_RED_DEEP : CURTAIN_RED} roughness={1} />
        </mesh>
      ))}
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

      {/* Curved balcony fronts and small side boxes sit above the stalls. */}
      {[7.1, 9].map((height, index) => (
        <mesh key={`balcony-${index}`} position={[0, height, 1.5]} rotation-x={-Math.PI / 2}>
          <torusGeometry args={[10.8 + index * 1.2, 0.24, 6, 48, Math.PI]} />
          <meshStandardMaterial color={index === 0 ? "#4d2b1d" : "#352016"} roughness={0.82} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <group key={`side-box-${side}`} position={[side * 10.3, 6.2, 0]}>
          <mesh>
            <boxGeometry args={[3.4, 1.5, 3.2]} />
            <meshStandardMaterial color="#4a2a1b" roughness={0.85} />
          </mesh>
          <mesh position={[0, -0.82, 0.12]}>
            <boxGeometry args={[3.7, 0.16, 3.4]} />
            <meshStandardMaterial color={GOLD} metalness={0.55} roughness={0.45} />
          </mesh>
        </group>
      ))}

      {/* Warm central chandelier, kept lightweight with shared geometry/materials. */}
      <group position={[0, 8.6, 2.4]} scale={[0.45, 0.45, 0.45]}>
        <mesh position={[0, 0.8, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 1.6, 6]} />
          <meshStandardMaterial color={GOLD} metalness={0.65} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, 0]}>
          <torusGeometry args={[1.1, 0.1, 6, 20]} />
          <meshStandardMaterial color={GOLD} metalness={0.65} roughness={0.35} />
        </mesh>
        {Array.from({ length: 8 }, (_, index) => {
          const angle = (index / 8) * Math.PI * 2;
          return (
            <mesh key={`chandelier-lamp-${index}`} position={[Math.cos(angle) * 1.05, -0.1, Math.sin(angle) * 1.05]}>
              <sphereGeometry args={[0.16, 8, 6]} />
              <meshBasicMaterial color="#ffd99a" />
            </mesh>
          );
        })}
        <pointLight intensity={12} distance={14} color="#ffd9a0" />
      </group>

      <SectionStands
        sections={sections}
        venueType="THEATRE"
        mode={mode}
        selectedSectionId={selectedSectionId}
        onSelectSection={onSelectSection}
        interactive
        showLabels={showLabels}
        surfaceOpacity={0.28}
      />
      <TheatreSeatBlocks
        sections={sections}
        geometries={layout.sections}
        selectedSectionId={selectedSectionId}
        interactive={mode === "picker"}
        onSelect={onSelectSection}
      />
      </group>
    </>
  );
}
