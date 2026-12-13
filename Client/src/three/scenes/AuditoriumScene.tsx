import { getAuditoriumLayout } from "./auditoriumLayout";

export function AuditoriumScene() {
  const layout = getAuditoriumLayout();

  return (
    <group>
      <mesh position={[0, 1.2, layout.stage.z]}>
        <boxGeometry args={[layout.stage.width, layout.stage.height, layout.stage.depth]} />
        <meshStandardMaterial color="#0c2839" emissive="#0b6e78" emissiveIntensity={0.75} />
      </mesh>
      <mesh position={[0, 0.25, -9]}>
        <boxGeometry args={[18, 0.5, 7]} />
        <meshStandardMaterial color="#a46b35" roughness={0.65} />
      </mesh>
      <mesh position={[0, -0.1, -8.8]}>
        <boxGeometry args={[16, 0.18, 5.5]} />
        <meshStandardMaterial color="#c48746" roughness={0.8} />
      </mesh>
      {Array.from({ length: layout.rows }, (_, row) => (
        <group key={row} position={[0, 0.5 + row * 0.62, 1 + row * 1.45]}>
          <mesh position={[0, -0.22, 0]}>
            <boxGeometry args={[24, 0.22, 1]} />
            <meshStandardMaterial color="#172c3d" />
          </mesh>
          {Array.from({ length: layout.seatsPerRow }, (_, seat) => (
            <mesh key={seat} position={[-10.8 + seat * 1.2, 0, 0]}>
              <boxGeometry args={[0.78, 0.6, 0.74]} />
              <meshStandardMaterial color={seat % layout.aisleEvery === 0 ? "#1b7d81" : "#17646d"} roughness={0.72} />
            </mesh>
          ))}
        </group>
      ))}
      {Array.from({ length: layout.ceilingLights }, (_, light) => (
        <pointLight key={light} position={[-10 + light * 2.5, 8, -8]} color="#f9bf72" intensity={8} distance={25} />
      ))}
      <mesh position={[0, 6, 0]}>
        <boxGeometry args={[26, 0.4, 34]} />
        <meshStandardMaterial color="#0a1b29" />
      </mesh>
    </group>
  );
}
