import { Stars } from "@react-three/drei";
import * as THREE from "three";

import { venueColors } from "../../lib/colors";
import { getStadiumLayout } from "./stadiumLayout";

export function StadiumScene() {
  const layout = getStadiumLayout();

  return (
    <group>
      <Stars radius={90} depth={45} count={850} factor={2.2} saturation={0.2} fade speed={0.25} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.15, 0]} receiveShadow>
        <planeGeometry args={[layout.pitch.width, layout.pitch.depth]} />
        <meshStandardMaterial color={venueColors.pitchBase} roughness={0.92} />
      </mesh>
      {layout.stripes.map((stripe, index) => (
        <mesh key={`stripe-${index}`} rotation={[-Math.PI / 2, 0, 0]} position={[stripe.x, -0.13, 0]}>
          <planeGeometry args={[stripe.width, stripe.depth]} />
          <meshStandardMaterial color={stripe.dark ? venueColors.pitchLight : venueColors.pitchDark} />
        </mesh>
      ))}
      <PitchMarkings />
      {layout.tiers.map((tier, index) => (
        <mesh key={tier.y} rotation={[-Math.PI / 2, 0, 0]} position={[0, tier.y, 0]} scale={[1.25, 0.9, 1]}>
          <ringGeometry args={[tier.inner, tier.outer, 128, 1]} />
          <meshStandardMaterial
            color={index === 1 ? venueColors.tealStandMid : venueColors.tealStand}
            roughness={0.8}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
      {layout.floodlights.map((light) => (
        <group key={`${light.x}-${light.z}`} position={[light.x, 0, light.z]}>
          <mesh position={[0, 9, 0]}>
            <cylinderGeometry args={[0.12, 0.2, 18, 8]} />
            <meshStandardMaterial color="#647b8e" metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh position={[0, 18.2, 0]}>
            <boxGeometry args={[1.8, 0.42, 0.3]} />
            <meshStandardMaterial color={venueColors.floodlight} emissive="#fbbf24" emissiveIntensity={3} />
          </mesh>
          <pointLight position={[0, 17, 0]} color="#c9f7ff" intensity={55} distance={28} />
        </group>
      ))}
      <mesh position={[0, 0.15, 0]}>
        <torusGeometry args={[20, 0.16, 8, 120]} />
        <meshStandardMaterial color="#19d7c4" emissive="#13b8a6" emissiveIntensity={0.9} />
      </mesh>
    </group>
  );
}

function PitchMarkings() {
  return (
    <group position={[0, -0.08, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.35, 1.43, 64]} />
        <meshBasicMaterial color="#d7f4e6" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.08, 0.12, 24]} />
        <meshBasicMaterial color="#e5fff3" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.035, 9]} />
        <meshBasicMaterial color="#d7f4e6" />
      </mesh>
      {[-1, 1].map((direction) => (
        <group key={direction} position={[direction * 6.1, 0, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.8, 5.2]} />
            <meshBasicMaterial color="#d7f4e6" wireframe />
          </mesh>
          <mesh position={[0, 0.4, direction * -4.7]}>
            <boxGeometry args={[2.1, 0.8, 0.15]} />
            <meshStandardMaterial color="#f2f7f4" metalness={0.35} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
