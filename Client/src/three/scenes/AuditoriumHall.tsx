import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import type { QualityTier } from "../hooks/useAdaptiveQuality";

interface BoxInstance {
  position: [number, number, number];
  size: [number, number, number];
  rotationY?: number;
}

function BoxInstances({
  instances,
  color,
  emissive = "#000000",
  emissiveIntensity = 0,
  qualityTier,
}: {
  instances: BoxInstance[];
  color: string;
  emissive?: string;
  emissiveIntensity?: number;
  qualityTier: QualityTier;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const material = useMemo(
    () => new THREE.MeshStandardMaterial({
      color,
      emissive,
      emissiveIntensity,
      roughness: 0.9,
      flatShading: true,
    }),
    [color, emissive, emissiveIntensity],
  );

  useEffect(() => () => {
    geometry.dispose();
    material.dispose();
  }, [geometry, material]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const transform = new THREE.Object3D();
    instances.forEach((instance, index) => {
      transform.position.set(...instance.position);
      transform.rotation.set(0, instance.rotationY ?? 0, 0);
      transform.scale.set(...instance.size);
      transform.updateMatrix();
      mesh.setMatrixAt(index, transform.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [instances]);

  if (instances.length === 0) return null;
  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, instances.length]}
      castShadow={qualityTier >= 2}
      receiveShadow={qualityTier >= 2}
      frustumCulled={false}
    />
  );
}

/** Closed 44 × 56 × 16m room shell with instanced slats and ceiling lights. */
export function AuditoriumHall({ qualityTier }: { qualityTier: QualityTier }) {
  const sideSlats = useMemo<BoxInstance[]>(() => {
    const slats: BoxInstance[] = [];
    for (const x of [-21.65, 21.65]) {
      for (let index = 0; index < 42; index += 1) {
        slats.push({
          position: [x, 8, -26 + index * 1.28],
          size: [0.14, 14.5, 0.12],
        });
      }
    }
    return slats;
  }, []);
  const backSlats = useMemo<BoxInstance[]>(() =>
    Array.from({ length: 32 }, (_, index) => ({
      position: [-20.5 + index * 1.32, 8, 27.65],
      size: [0.12, 14.5, 0.14],
    })),
  []);
  const carpetStripes = useMemo<BoxInstance[]>(() =>
    Array.from({ length: 19 }, (_, index) => ({
      position: [0, 0.012, -25 + index * 2.8],
      size: [43.5, 0.006, 0.018],
    })),
  []);
  const ceilingLights = useMemo<BoxInstance[]>(() => {
    const lights: BoxInstance[] = [];
    const step = qualityTier >= 2 ? 5 : 7;
    for (let x = -18; x <= 18; x += step) {
      for (let z = -24; z <= 24; z += step) {
        lights.push({
          position: [x, 15.88, z],
          size: [0.72, 0.08, 0.72],
        });
      }
    }
    return lights;
  }, [qualityTier]);
  const truss = useMemo<BoxInstance[]>(() => [
    { position: [0, 13.7, -23.7], size: [20, 0.28, 0.32] },
    { position: [-9.8, 13.2, -22.8], size: [0.28, 0.28, 3.2] },
    { position: [9.8, 13.2, -22.8], size: [0.28, 0.28, 3.2] },
  ], []);
  const exits = useMemo<BoxInstance[]>(() => [
    { position: [-19.8, 7.2, 26.2], size: [1.4, 0.42, 0.12] },
    { position: [19.8, 7.2, 26.2], size: [1.4, 0.42, 0.12] },
  ], []);
  const aisleLights = useMemo<BoxInstance[]>(() => {
    const lights: BoxInstance[] = [];
    for (let z = -13; z <= 10; z += 1.5) {
      for (const x of [-1, 1]) {
        lights.push({ position: [x, 0.1, z], size: [0.12, 0.1, 0.42] });
      }
    }
    return lights;
  }, []);

  return (
    <group>
      <ambientLight intensity={0.56} color="#dbe8f5" />
      <hemisphereLight intensity={0.24} color="#c6d8ed" groundColor="#101722" />
      <directionalLight
        position={[0, 14, -9]}
        intensity={0.72}
        color="#c8dfff"
        castShadow={qualityTier >= 2}
      />

      <mesh position={[0, -0.08, 0]} receiveShadow={qualityTier >= 2}>
        <boxGeometry args={[44, 0.16, 56]} />
        <meshStandardMaterial color="#141c27" roughness={0.98} flatShading />
      </mesh>
      <mesh position={[0, 0.01, 0]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[43.8, 55.8]} />
        <meshStandardMaterial color="#1a2430" roughness={1} />
      </mesh>
      <BoxInstances instances={carpetStripes} color="#202a36" qualityTier={qualityTier} />

      <mesh position={[-22.2, 8, 0]}>
        <boxGeometry args={[0.45, 16, 56]} />
        <meshStandardMaterial color="#111923" roughness={0.96} flatShading />
      </mesh>
      <mesh position={[22.2, 8, 0]}>
        <boxGeometry args={[0.45, 16, 56]} />
        <meshStandardMaterial color="#111923" roughness={0.96} flatShading />
      </mesh>
      <mesh position={[0, 8, 27.9]}>
        <boxGeometry args={[44, 16, 0.45]} />
        <meshStandardMaterial color="#111923" roughness={0.96} flatShading />
      </mesh>
      <mesh position={[0, 8, -27.9]}>
        <boxGeometry args={[44, 16, 0.45]} />
        <meshStandardMaterial color="#111923" roughness={0.96} flatShading />
      </mesh>
      <BoxInstances instances={sideSlats} color="#2b3948" qualityTier={qualityTier} />
      <BoxInstances instances={backSlats} color="#2b3948" qualityTier={qualityTier} />

      <mesh position={[0, 16, 0]} rotation-x={Math.PI / 2}>
        <planeGeometry args={[44, 56]} />
        <meshStandardMaterial color="#101722" roughness={0.95} side={THREE.DoubleSide} />
      </mesh>
      <BoxInstances
        instances={ceilingLights}
        color="#d4e6f5"
        emissive="#a7d6ff"
        emissiveIntensity={qualityTier >= 2 ? 0.22 : 0.12}
        qualityTier={qualityTier}
      />
      <BoxInstances instances={truss} color="#273442" qualityTier={qualityTier} />
      <BoxInstances
        instances={exits}
        color="#72e5ad"
        emissive="#3bcf83"
        emissiveIntensity={0.4}
        qualityTier={qualityTier}
      />
      <BoxInstances
        instances={aisleLights}
        color="#ffd23f"
        emissive="#ffd23f"
        emissiveIntensity={0.38}
        qualityTier={qualityTier}
      />

      {/* Rear circulation rail beyond the last audience row. */}
      <mesh position={[0, 1.05, 10.8]}>
        <boxGeometry args={[40, 0.1, 0.1]} />
        <meshStandardMaterial color="#667789" metalness={0.55} roughness={0.45} />
      </mesh>
      {Array.from({ length: 9 }, (_, index) => (
        <mesh key={`rail-post-${index}`} position={[-19 + index * 4.75, 0.52, 10.8]}>
          <boxGeometry args={[0.08, 1.05, 0.08]} />
          <meshStandardMaterial color="#667789" metalness={0.55} roughness={0.45} />
        </mesh>
      ))}
    </group>
  );
}
