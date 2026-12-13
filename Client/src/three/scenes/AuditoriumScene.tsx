import { useEffect, useMemo } from "react";

import { makeScreenTexture } from "../venueParts";
import { SectionStands } from "../SectionStands";
import type { VenueSceneProps } from "../venueSceneRegistry";

/**
 * Auditorium: stage with a glowing screen, curved rising rows, aisles between
 * the three sections, side walls and dim ceiling light strips.
 */
export function AuditoriumScene({
  sections,
  mode,
  selectedSectionId,
  onSelectSection,
  showLabels,
}: VenueSceneProps) {
  const screenTexture = useMemo(() => makeScreenTexture("VENUX LIVE", "Frontier AI Summit 2030"), []);

  useEffect(() => {
    return () => screenTexture.dispose();
  }, [screenTexture]);

  return (
    <group>
      <color attach="background" args={["#f4efe6"]} />
      <fogExp2 attach="fog" args={["#f4efe6", 0.016]} />
      <ambientLight intensity={0.48} color="#fff4d6" />
      <spotLight
        position={[0, 12, 2]}
        angle={0.7}
        penumbra={0.8}
        intensity={260}
        distance={45}
        color="#ffe8a3"
        target-position={[0, 1, -12]}
      />
      <pointLight position={[0, 7.5, -11]} intensity={70} distance={30} color="#ffd23f" />

      {/* Carpeted floor */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -2]} receiveShadow>
        <planeGeometry args={[42, 40]} />
        <meshStandardMaterial color="#d8cdbb" roughness={1} />
      </mesh>

      {/* Stage */}
      <mesh position={[0, 0.5, -12]} receiveShadow castShadow>
        <boxGeometry args={[13, 1, 5.5]} />
        <meshStandardMaterial color="#39352f" roughness={0.9} />
      </mesh>
      {/* Stage edge glow */}
      <mesh position={[0, 1.02, -9.2]}>
        <boxGeometry args={[13, 0.06, 0.12]} />
        <meshStandardMaterial color="#ffd23f" emissive="#ffd23f" emissiveIntensity={0.6} />
      </mesh>

      {/* Big screen */}
      <mesh position={[0, 5.2, -14.6]}>
        <planeGeometry args={[15, 6.4]} />
        <meshBasicMaterial map={screenTexture} toneMapped={false} />
      </mesh>
      <mesh position={[0, 5.2, -14.7]}>
        <planeGeometry args={[15.8, 7.2]} />
        <meshStandardMaterial color="#171716" roughness={0.8} />
      </mesh>

      {/* Side walls */}
      <mesh position={[-16.5, 5, -4]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[26, 10]} />
        <meshStandardMaterial color="#c9bead" roughness={1} />
      </mesh>
      <mesh position={[16.5, 5, -4]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[26, 10]} />
        <meshStandardMaterial color="#c9bead" roughness={1} />
      </mesh>
      {/* Back wall and simple timber paneling */}
      <mesh position={[0, 5, 15.5]}>
        <planeGeometry args={[33, 10]} />
        <meshStandardMaterial color="#32261d" roughness={1} />
      </mesh>
      {Array.from({ length: 18 }, (_, index) => (
        <mesh key={`wall-panel-${index}`} position={[-15.3 + index * 1.8, 5, 15.25]}>
          <boxGeometry args={[1.25, 9, 0.14]} />
          <meshStandardMaterial color={index % 2 === 0 ? "#60452f" : "#493523"} roughness={0.86} />
        </mesh>
      ))}

      {/* Low aisle step lights mark circulation without touching seat geometry. */}
      {[-10, 10].flatMap((x) =>
        Array.from({ length: 8 }, (_, index) => (
          <mesh key={`aisle-light-${x}-${index}`} position={[x, 0.08, -9 + index * 3]}>
            <boxGeometry args={[0.32, 0.08, 0.2]} />
            <meshStandardMaterial color="#ffd36b" emissive="#ffc857" emissiveIntensity={0.55} />
          </mesh>
        )),
      )}

      {/* Ceiling + dim light strips */}
      <mesh position={[0, 10, -3]} rotation-x={Math.PI / 2}>
        <planeGeometry args={[33, 26]} />
        <meshStandardMaterial color="#ddd3c3" roughness={1} />
      </mesh>
      {[-9, -4.5, 0, 4.5, 9].map((x) => (
        <mesh key={x} position={[x, 9.85, -3]}>
          <boxGeometry args={[0.5, 0.08, 18]} />
          <meshStandardMaterial color="#ffd23f" emissive="#ffd23f" emissiveIntensity={0.35} />
        </mesh>
      ))}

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
