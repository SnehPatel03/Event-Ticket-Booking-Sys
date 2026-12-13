import { useEffect, useMemo } from "react";
import * as THREE from "three";

import { seededUnit } from "./arcStandGeometry";

/** Deterministic star field on a dome (stadium night sky). */
export function StarDome({ count = 500, radius = 150 }: { count?: number; radius?: number }) {
  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const u = seededUnit(i * 3 + 1);
      const v = seededUnit(i * 3 + 2);
      const theta = u * Math.PI * 2;
      const phi = Math.acos(1 - v * 0.85); // upper dome bias
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.cos(phi) + 10;
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }
    const buffer = new THREE.BufferGeometry();
    buffer.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return buffer;
  }, [count, radius]);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  return (
    <points geometry={geometry}>
      <pointsMaterial color="#dce9ff" size={2.2} sizeAttenuation transparent opacity={0.9} fog={false} />
    </points>
  );
}

/** Floodlight tower: pole + emissive head that feeds the bloom pass. */
export function FloodlightTower({
  position,
  rotationY = 0,
  height = 17,
}: {
  position: [number, number, number];
  rotationY?: number;
  height?: number;
}) {
  return (
    <group position={position} rotation-y={rotationY}>
      <mesh position={[0, height / 2, 0]}>
        <cylinderGeometry args={[0.22, 0.34, height, 6]} />
        <meshStandardMaterial color="#26374f" roughness={0.85} />
      </mesh>
      <mesh position={[0, height + 0.5, 0]}>
        <boxGeometry args={[3.4, 1.5, 0.5]} />
        <meshStandardMaterial
          color="#dfeaff"
          emissive="#eaf4ff"
          emissiveIntensity={2.6}
          roughness={0.4}
        />
      </mesh>
      <mesh position={[0, height + 0.5, 0.55]}>
        <boxGeometry args={[3.0, 1.1, 0.1]} />
        <meshBasicMaterial color="#f2f8ff" />
      </mesh>
    </group>
  );
}

/** Canvas texture helpers — disposed by the caller via disposeTexture(). */
export function makePitchTexture(stripes = 12): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext("2d")!;
  const stripeWidth = canvas.width / stripes;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? "#1f9d4d" : "#17803e";
    ctx.fillRect(i * stripeWidth, 0, stripeWidth + 1, canvas.height);
  }
  // Pitch markings.
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 5;
  ctx.strokeRect(28, 28, canvas.width - 56, canvas.height - 56);
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2, 28);
  ctx.lineTo(canvas.width / 2, canvas.height - 28);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height / 2, 86, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height / 2, 5, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function makeScreenTexture(title: string, subtitle: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  gradient.addColorStop(0, "#171716");
  gradient.addColorStop(0.55, "#292720");
  gradient.addColorStop(1, "#433b2a");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "rgba(255,210,63,0.32)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 9; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * 128 - 100, canvas.height);
    ctx.lineTo(i * 128 + 60, 0);
    ctx.stroke();
  }
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd23f";
  ctx.font = "700 92px Inter, system-ui, sans-serif";
  ctx.fillText(title, canvas.width / 2, 226);
  ctx.fillStyle = "rgba(248,250,252,0.85)";
  ctx.font = "500 44px Inter, system-ui, sans-serif";
  ctx.fillText(subtitle, canvas.width / 2, 306);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function disposeTexture(texture: THREE.Texture | null | undefined) {
  texture?.dispose();
}
