import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import type { QualityTier } from "../hooks/useAdaptiveQuality";

const STAGE_Z = -20.5;

function StageSpotCones({ count, visible }: { count: number; visible: boolean }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => new THREE.ConeGeometry(2.5, 11.4, 10, 1, true), []);
  const material = useMemo(
    () => new THREE.MeshBasicMaterial({
      color: "#ffd68a",
      transparent: true,
      opacity: 0.055,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
    [],
  );

  useEffect(() => () => {
    geometry.dispose();
    material.dispose();
  }, [geometry, material]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const transform = new THREE.Object3D();
    for (let index = 0; index < count; index += 1) {
      const x = -8 + (16 * index) / Math.max(1, count - 1);
      transform.position.set(x, 7.55, -21.5);
      transform.rotation.set(0, 0, 0);
      transform.scale.set(0.72, 1, 1);
      transform.updateMatrix();
      mesh.setMatrixAt(index, transform.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [count]);

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, count]}
      visible={visible}
      frustumCulled={false}
    />
  );
}

/** Stage, upright display, lectern, speaker stacks and restrained spot beams. */
export function AuditoriumStage({ qualityTier }: { qualityTier: QualityTier }) {
  const spotCount = qualityTier >= 2 ? 7 : 3;
  return (
    <group>
      <spotLight
        position={[0, 13.1, -22]}
        target-position={[0, 1, -15]}
        angle={0.44}
        penumbra={0.78}
        intensity={qualityTier >= 2 ? 48 : 30}
        distance={28}
        color="#ffe2ad"
        castShadow={false}
      />

      {/* 18 × 9m platform, with a clear front lip and short wing steps. */}
      <mesh position={[0, 0.6, STAGE_Z]} receiveShadow={qualityTier >= 2}>
        <boxGeometry args={[18, 1.2, 9]} />
        <meshStandardMaterial color="#253342" roughness={0.76} flatShading />
      </mesh>
      <mesh position={[0, 1.19, STAGE_Z + 4.48]}>
        <boxGeometry args={[18, 0.12, 0.16]} />
        <meshStandardMaterial
          color="#ffd23f"
          emissive="#ffd23f"
          emissiveIntensity={0.24}
          roughness={0.52}
        />
      </mesh>
      {[-10.15, 10.15].map((x) => (
        <group key={`stage-step-${x}`}>
          <mesh position={[x, 0.18, STAGE_Z + 3.25]}>
            <boxGeometry args={[2.3, 0.36, 2.1]} />
            <meshStandardMaterial color="#334354" roughness={0.82} flatShading />
          </mesh>
          <mesh position={[x, 0.38, STAGE_Z + 2.35]}>
            <boxGeometry args={[2.3, 0.4, 1.05]} />
            <meshStandardMaterial color="#3b4b5b" roughness={0.82} flatShading />
          </mesh>
        </group>
      ))}

      {/* Screen is square to the audience and faces +Z. */}
      <mesh position={[0, 8.1, -26.42]}>
        <boxGeometry args={[16.8, 7.8, 0.42]} />
        <meshStandardMaterial color="#080e15" roughness={0.55} metalness={0.2} />
      </mesh>
      <mesh position={[0, 8.1, -26.18]}>
        <planeGeometry args={[16, 7]} />
        <meshStandardMaterial
          color="#a4f4dc"
          emissive="#56e6bd"
          emissiveIntensity={qualityTier >= 2 ? 1.35 : 0.85}
          toneMapped={false}
          roughness={1}
        />
      </mesh>

      {/* Lectern at centre front. */}
      <mesh position={[0, 2.05, STAGE_Z + 2.45]} castShadow={qualityTier >= 2}>
        <boxGeometry args={[0.86, 1.42, 0.62]} />
        <meshStandardMaterial color="#111a24" roughness={0.65} flatShading />
      </mesh>
      <mesh position={[0, 2.8, STAGE_Z + 2.2]} rotation-x={-0.16}>
        <boxGeometry args={[1.18, 0.12, 0.82]} />
        <meshStandardMaterial color="#ffd23f" roughness={0.48} flatShading />
      </mesh>
      <mesh position={[0, 2.12, STAGE_Z + 2.125]}>
        <boxGeometry args={[0.48, 0.56, 0.04]} />
        <meshBasicMaterial color="#62e6bd" toneMapped={false} />
      </mesh>

      {/* Stacks are compact and sit outside the presentation area. */}
      {[-9.2, 9.2].map((x) => (
        <group key={`speaker-${x}`} position={[x, 0, STAGE_Z + 2.5]}>
          <mesh position={[0, 1.35, 0]}>
            <boxGeometry args={[1.3, 2.7, 1.15]} />
            <meshStandardMaterial color="#0d141d" roughness={0.86} flatShading />
          </mesh>
          <mesh position={[0, 1.35, 0.59]}>
            <boxGeometry args={[0.92, 2.25, 0.035]} />
            <meshStandardMaterial color="#263445" roughness={0.95} />
          </mesh>
        </group>
      ))}

      {Array.from({ length: spotCount }, (_, index) => {
        const x = -8 + (16 * index) / Math.max(1, spotCount - 1);
        return (
          <mesh key={`spot-fixture-${index}`} position={[x, 13.48, -22.1]}>
            <boxGeometry args={[0.5, 0.22, 0.42]} />
            <meshStandardMaterial
              color="#fff1ce"
              emissive="#ffd68a"
              emissiveIntensity={0.42}
            />
          </mesh>
        );
      })}
      <StageSpotCones count={spotCount} visible={qualityTier >= 2} />
    </group>
  );
}
