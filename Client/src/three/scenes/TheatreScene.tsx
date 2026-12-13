import * as THREE from "three";

import { getTheatreLayout } from "./theatreLayout";

export function TheatreScene() {
  const layout = getTheatreLayout();

  return (
    <group>
      <mesh position={[0, 2, -11]}>
        <boxGeometry args={[15, 8, 0.6]} />
        <meshStandardMaterial color="#2d0d1f" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.2, layout.proscenium.z]}>
        <boxGeometry args={[layout.proscenium.width, layout.proscenium.height, 0.2]} />
        <meshStandardMaterial color="#e7a443" emissive="#9b3c1c" emissiveIntensity={0.3} />
      </mesh>
      <mesh position={[0, -0.2, -8]}>
        <boxGeometry args={[18, 0.55, 7]} />
        <meshStandardMaterial color="#3f1e20" roughness={0.5} />
      </mesh>
      {[-7, 7].map((x) => (
        <mesh key={x} position={[x, 2, -9.5]}>
          <boxGeometry args={[1.8, 9, 1.4]} />
          <meshStandardMaterial color="#751d35" roughness={0.75} />
        </mesh>
      ))}
      {Array.from({ length: layout.stallsTiers }, (_, tier) => (
        <mesh key={tier} rotation={[-Math.PI / 2, 0, 0]} position={[0, 1 + tier * 1.9, 0]} scale={[0.92, 0.62, 1]}>
          <ringGeometry args={[7 + tier * 1.25, 9 + tier * 1.25, 96, 1, Math.PI * 0.12, Math.PI * 0.76]} />
          <meshStandardMaterial color={tier === 1 ? "#75213d" : "#4d1932"} side={THREE.DoubleSide} roughness={0.7} />
        </mesh>
      ))}
      {layout.spots.map((x) => (
        <spotLight key={x} position={[x, 10, -8]} angle={0.35} penumbra={0.55} intensity={35} color="#ffd58b" distance={28} />
      ))}
      {layout.boxes.map((x) => (
        <mesh key={`box-${x}`} position={[x, 4.2, -3]}>
          <boxGeometry args={[2.2, 1.4, 1.6]} />
          <meshStandardMaterial color="#8a2a45" roughness={0.55} />
        </mesh>
      ))}
      <mesh position={[0, 7, 0]}>
        <boxGeometry args={[22, 0.4, 30]} />
        <meshStandardMaterial color="#251626" />
      </mesh>
    </group>
  );
}
