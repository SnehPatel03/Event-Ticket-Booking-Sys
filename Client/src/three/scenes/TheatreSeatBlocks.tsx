import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { sectionPriceTierColor } from "../../lib/colors";
import {
  layoutSectionSeats,
  type SectionArcGeometry,
} from "../../lib/venueGeometry";
import type { EventSection } from "../../features/events/types";

const position = new THREE.Vector3();
const rotation = new THREE.Euler();
const quaternion = new THREE.Quaternion();
const scale = new THREE.Vector3();
const matrix = new THREE.Matrix4();
const color = new THREE.Color();

function makeTheatreSeatGeometry() {
  const base = new THREE.BoxGeometry(0.56, 0.14, 0.48);
  base.translate(0, 0.07, 0);
  const back = new THREE.BoxGeometry(0.56, 0.48, 0.1);
  back.translate(0, 0.36, -0.19);
  const geometry = mergeGeometries([base, back]);
  base.dispose();
  back.dispose();
  if (!geometry) throw new Error("Could not build theatre seat geometry");
  geometry.computeVertexNormals();
  return geometry;
}

function TheatreSectionSeats({
  section,
  sections,
  geometry,
  seatGeometry,
  riserGeometry,
  material,
  riserMaterial,
  hidden,
  onSelect,
}: {
  section: EventSection;
  sections: EventSection[];
  geometry: SectionArcGeometry;
  seatGeometry: THREE.BufferGeometry;
  riserGeometry: THREE.BufferGeometry;
  material: THREE.MeshStandardMaterial;
  riserMaterial: THREE.MeshStandardMaterial;
  hidden: boolean;
  onSelect(sectionId: string): void;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const riserRef = useRef<THREE.InstancedMesh>(null);
  const placements = useMemo(() => layoutSectionSeats(geometry), [geometry]);
  const sectionColor = sectionPriceTierColor(section, sections);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    const risers = riserRef.current;
    if (!mesh || !risers) return;
    placements.forEach((seat, index) => {
      position.set(seat.x, seat.y + 0.025, seat.z);
      rotation.set(0, seat.rotation, 0);
      quaternion.setFromEuler(rotation);
      scale.set(1, 1, 1);
      matrix.compose(position, quaternion, scale);
      mesh.setMatrixAt(index, matrix);
      color.setHex(sectionColor);
      mesh.setColorAt(index, color);

      position.set(seat.x, seat.y - 0.17, seat.z);
      scale.set(0.72, 0.34, 0.74);
      matrix.compose(position, quaternion, scale);
      risers.setMatrixAt(index, matrix);
      color.setHex(sectionColor).multiplyScalar(0.34);
      risers.setColorAt(index, color);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    risers.instanceMatrix.needsUpdate = true;
    if (risers.instanceColor) risers.instanceColor.needsUpdate = true;
  }, [placements, sectionColor]);

  if (placements.length === 0) return null;
  return (
    <group visible={!hidden}>
      <instancedMesh
        ref={riserRef}
        args={[riserGeometry, riserMaterial, placements.length]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={meshRef}
        args={[seatGeometry, material, placements.length]}
        frustumCulled={false}
        onClick={(event) => {
          event.stopPropagation();
          onSelect(section.id);
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "default";
        }}
      />
    </group>
  );
}

/** One instanced seat mesh per theatre section for a clear, selectable rake. */
export function TheatreSeatBlocks({
  sections,
  geometries,
  selectedSectionId,
  interactive,
  onSelect,
}: {
  sections: EventSection[];
  geometries: Map<string, SectionArcGeometry>;
  selectedSectionId: string | null;
  interactive: boolean;
  onSelect(sectionId: string): void;
}) {
  const seatGeometry = useMemo(makeTheatreSeatGeometry, []);
  const riserGeometry = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const material = useMemo(
    () => new THREE.MeshStandardMaterial({ roughness: 0.78, flatShading: true }),
    [],
  );
  const riserMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ roughness: 0.92, flatShading: true }),
    [],
  );

  useEffect(() => () => {
    seatGeometry.dispose();
    riserGeometry.dispose();
    material.dispose();
    riserMaterial.dispose();
  }, [seatGeometry, riserGeometry, material, riserMaterial]);

  return (
    <group>
      {sections.map((section) => {
        const geometry = geometries.get(section.id);
        if (!geometry) return null;
        return (
          <TheatreSectionSeats
            key={section.id}
            section={section}
            sections={sections}
            geometry={geometry}
            seatGeometry={seatGeometry}
            riserGeometry={riserGeometry}
            material={material}
            riserMaterial={riserMaterial}
            hidden={interactive && selectedSectionId === section.id}
            onSelect={onSelect}
          />
        );
      })}
    </group>
  );
}
