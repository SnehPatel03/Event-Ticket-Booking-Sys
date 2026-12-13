import * as THREE from "three";
import type { SectionArcGeometry } from "../lib/venueGeometry";

/**
 * Deterministic swept-arc stand geometry: a raked slab following the section's
 * ellipse arc, with a front facade and back wall. One geometry is shared by
 * every section of the same tier shape (memoised by the caller).
 */

const ARC_SEGMENTS = 26;

export function buildArcStandGeometry(
  geometry: SectionArcGeometry,
  options: { frontDrop?: number } = {},
): THREE.BufferGeometry {
  const { radiusX, radiusZ, baseY, rows, rowRise, rowDepth, angleStart, angleEnd, tier } = geometry;
  const frontDrop = options.frontDrop ?? (tier > 0 ? Math.max(2.4, baseY - 0.4) : 0.8);

  // Profile in the (radial offset, height) plane, front → back.
  const topFront = -0.35;
  const topBack = rows * rowDepth + 0.45;
  const profile: Array<[number, number]> = [
    [topFront, -frontDrop], // front bottom (facade)
    [topFront, -0.42], // front top edge
    [topBack, rows * rowRise - 0.42], // raked top surface
    [topBack, rows * rowRise - 1.5], // back bottom
  ];

  const positions: number[] = [];
  const indices: number[] = [];
  const uvs: number[] = [];

  for (let i = 0; i <= ARC_SEGMENTS; i += 1) {
    const angle = angleStart + ((angleEnd - angleStart) * i) / ARC_SEGMENTS;
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    profile.forEach(([offset, height], p) => {
      positions.push(
        (radiusX + offset) * sin,
        baseY + height,
        (radiusZ + offset) * cos,
      );
      uvs.push(i / ARC_SEGMENTS, p / (profile.length - 1));
    });
  }

  const rowLength = profile.length;
  for (let i = 0; i < ARC_SEGMENTS; i += 1) {
    for (let p = 0; p < rowLength - 1; p += 1) {
      const a = i * rowLength + p;
      const b = a + rowLength;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }

  const buffer = new THREE.BufferGeometry();
  buffer.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  buffer.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  buffer.setIndex(indices);
  buffer.computeVertexNormals();
  return buffer;
}

/** Deterministic pseudo-random in [0,1) from an integer seed. */
export function seededUnit(seed: number): number {
  let h = Math.imul(seed ^ 0x9e3779b9, 2246822519);
  h = Math.imul(h ^ (h >>> 15), 3266489917);
  h ^= h >>> 13;
  return ((h >>> 0) % 100000) / 100000;
}
