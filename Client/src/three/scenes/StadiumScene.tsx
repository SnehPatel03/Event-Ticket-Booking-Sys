import { useEffect, useMemo } from "react";
import * as THREE from "three";

import { disposeTexture, FloodlightTower, makePitchTexture, StarDome } from "../venueParts";
import { SectionStands } from "../SectionStands";
import { venueScaleOf } from "../../lib/venueGeometry";
import type { VenueSceneProps } from "../venueSceneRegistry";

const CITY_BUILDINGS = Array.from({ length: 64 }, (_, index) => {
  const angle = (index / 64) * Math.PI * 2;
  return {
    angle,
    radius: 78 + (index % 2) * 2,
    height: 7 + ((index * 7) % 11),
    width: 6.2 + (index % 3) * 0.8,
    shade: index % 3,
  };
});

/** A quiet night sky and distant city ring give the open arena a sense of place. */
function StadiumEnvironment() {
  return (
    <group>
      <mesh>
        <sphereGeometry args={[150, 40, 28]} />
        <shaderMaterial
          side={THREE.BackSide}
          depthWrite={false}
          fog={false}
          vertexShader={`
            varying vec3 vWorldPosition;
            void main() {
              vec4 worldPosition = modelMatrix * vec4(position, 1.0);
              vWorldPosition = worldPosition.xyz;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `}
          fragmentShader={`
            varying vec3 vWorldPosition;
            void main() {
              float skyHeight = normalize(vWorldPosition).y;
              float gradient = smoothstep(-0.24, 0.72, skyHeight);
              vec3 horizon = vec3(0.16, 0.24, 0.34);
              vec3 zenith = vec3(0.025, 0.045, 0.09);
              vec3 color = mix(horizon, zenith, gradient);
              float glow = exp(-pow((skyHeight - 0.015) / 0.15, 2.0)) * 0.13;
              color += vec3(0.85, 0.36, 0.17) * glow;
              gl_FragColor = vec4(color, 1.0);
            }
          `}
        />
      </mesh>

      {CITY_BUILDINGS.map((building, index) => (
        <group
          key={`city-${index}`}
          position={[
            Math.sin(building.angle) * building.radius,
            0,
            Math.cos(building.angle) * building.radius,
          ]}
          rotation-y={building.angle}
        >
          <mesh position={[0, building.height / 2, 0]}>
            <boxGeometry args={[building.width, building.height, 4.5]} />
            <meshStandardMaterial
              color={
                building.shade === 0
                  ? "#354252"
                  : building.shade === 1
                    ? "#3c4655"
                    : "#303d4d"
              }
              roughness={0.95}
              metalness={0.08}
            />
          </mesh>
          {Array.from({ length: Math.max(1, Math.floor(building.height / 4)) }, (_, row) => (
            <mesh key={`window-${row}`} position={[0, 1.8 + row * 3.2, -2.31]}>
              <boxGeometry args={[0.9, 0.22, 0.035]} />
              <meshBasicMaterial color={row % 2 === index % 2 ? "#ffca67" : "#78b8c9"} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/** A marked stadium pitch surrounded by a continuous oval seating bowl. */
export function StadiumScene({
  sections,
  mode,
  selectedSectionId,
  onSelectSection,
  showLabels,
}: VenueSceneProps) {
  const pitchTexture = useMemo(() => makePitchTexture(14), []);
  const venueScale = venueScaleOf(sections);

  useEffect(() => () => disposeTexture(pitchTexture), [pitchTexture]);

  return (
    <group scale={[venueScale, 1, venueScale]}>
      <fogExp2 attach="fog" args={["#182330", 0.006]} />
      <StadiumEnvironment />
      <StarDome />
      <ambientLight intensity={0.58} color="#d5d8dc" />
      <hemisphereLight intensity={0.34} color="#c5d2df" groundColor="#302d29" />
      <directionalLight position={[18, 32, 12]} intensity={1.05} color="#f2f3f4" />
      <pointLight position={[-26, 20, -22]} intensity={135} distance={90} color="#f5f7fa" />
      <pointLight position={[26, 20, -22]} intensity={135} distance={90} color="#f5f7fa" />
      <pointLight position={[-26, 20, 22]} intensity={135} distance={90} color="#f5f7fa" />
      <pointLight position={[26, 20, 22]} intensity={135} distance={90} color="#f5f7fa" />

      <mesh rotation-x={-Math.PI / 2} position={[0, -0.02, 0]} receiveShadow>
        <circleGeometry args={[43, 64]} />
        <meshStandardMaterial color="#1a222b" roughness={0.96} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, 0]} receiveShadow>
        <circleGeometry args={[21, 64]} />
        <meshStandardMaterial color="#254d36" roughness={0.95} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.045, 0]}>
        <ringGeometry args={[20.85, 21.2, 64]} />
        <meshStandardMaterial color="#d7e7cf" roughness={0.78} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.06, 0]} receiveShadow>
        <planeGeometry args={[35, 21.6]} />
        <meshStandardMaterial map={pitchTexture} roughness={0.94} />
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
