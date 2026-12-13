import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { sectionPriceTierColor } from "../../lib/colors";
import { layoutSectionSeats, type AuditoriumRowLayout, type SectionArcGeometry } from "../../lib/venueGeometry";
import type { EventSection } from "../../features/events/types";
import { useVenueLayout } from "../hooks/useSectionLayout";
import { BoxInstances, type BoxInstance } from "./AuditoriumHall";
import type { QualityTier } from "../hooks/useAdaptiveQuality";

const RISER_SEGMENTS = 8;
const seatPosition = new THREE.Vector3();
const seatScale = new THREE.Vector3();
const seatRotation = new THREE.Euler();
const seatQuaternion = new THREE.Quaternion();
const seatMatrix = new THREE.Matrix4();
const seatColor = new THREE.Color();

function makeSeatGeometry(): THREE.BufferGeometry {
  const base = new THREE.BoxGeometry(0.62, 0.14, 0.56);
  base.translate(0, 0.07, 0);
  const back = new THREE.BoxGeometry(0.62, 0.52, 0.12);
  back.translate(0, 0.38, -0.21);
  const geometry = mergeGeometries([base, back]);
  base.dispose();
  back.dispose();
  if (!geometry) throw new Error("Could not build auditorium seat geometry");
  geometry.computeVertexNormals();
  return geometry;
}

function rowZ(row: AuditoriumRowLayout, x: number): number {
  const centerX = (row.leftX + row.rightX) / 2;
  const halfWidth = Math.max((row.rightX - row.leftX) / 2, 0.01);
  const normalizedX = (x - centerX) / halfWidth;
  return row.centerZ + row.bow * normalizedX * normalizedX;
}

function SectionSeatBlock({
  section,
  sections,
  geometry,
  selected,
  hovered,
  interactive,
  qualityTier,
  onSelect,
  onHover,
}: {
  section: EventSection;
  sections: EventSection[];
  geometry: SectionArcGeometry;
  selected: boolean;
  hovered: boolean;
  interactive: boolean;
  qualityTier: QualityTier;
  onSelect(sectionId: string): void;
  onHover(sectionId: string | null): void;
}) {
  const seatsRef = useRef<THREE.InstancedMesh>(null);
  const risersRef = useRef<THREE.InstancedMesh>(null);
  const rows = geometry.auditoriumRows ?? [];
  const seatPlacements = useMemo(() => layoutSectionSeats(geometry), [geometry]);
  const seatGeometry = useMemo(makeSeatGeometry, []);
  const riserGeometry = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const seatMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({
      color: "#ffffff",
      roughness: 0.78,
      metalness: 0.04,
      flatShading: true,
    }),
    [],
  );
  const riserMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({
      color: "#202a35",
      roughness: 0.92,
      flatShading: true,
    }),
    [],
  );
  const sectionColor = sectionPriceTierColor(section, sections);
  const riserCount = rows.length * RISER_SEGMENTS;

  useEffect(() => () => {
    seatGeometry.dispose();
    riserGeometry.dispose();
    seatMaterial.dispose();
    riserMaterial.dispose();
  }, [seatGeometry, riserGeometry, seatMaterial, riserMaterial]);

  useLayoutEffect(() => {
    const seatMesh = seatsRef.current;
    const riserMesh = risersRef.current;
    if (seatMesh) {
      seatPlacements.forEach((seat, index) => {
        seatPosition.set(
          seat.x,
          seat.y + (selected || hovered ? 0.035 : 0),
          seat.z,
        );
        seatRotation.set(0, seat.rotation, 0);
        seatQuaternion.setFromEuler(seatRotation);
        seatScale.set(1, 1, 1);
        seatMatrix.compose(seatPosition, seatQuaternion, seatScale);
        seatMesh.setMatrixAt(index, seatMatrix);
        seatColor.setHex(sectionColor);
        seatMesh.setColorAt(index, seatColor);
      });
      seatMesh.instanceMatrix.needsUpdate = true;
      if (seatMesh.instanceColor) seatMesh.instanceColor.needsUpdate = true;
    }
    if (riserMesh) {
      let index = 0;
      rows.forEach((row) => {
        for (let segment = 0; segment < RISER_SEGMENTS; segment += 1) {
          const segmentStart = row.leftX + ((row.rightX - row.leftX) * segment) / RISER_SEGMENTS;
          const segmentEnd = row.leftX + ((row.rightX - row.leftX) * (segment + 1)) / RISER_SEGMENTS;
          const x = (segmentStart + segmentEnd) / 2;
          const normalizedX = (x - (row.leftX + row.rightX) / 2) / Math.max((row.rightX - row.leftX) / 2, 0.01);
          const slope = (2 * row.bow * normalizedX) / Math.max((row.rightX - row.leftX) / 2, 0.01);
          seatPosition.set(x, row.y - 0.11, rowZ(row, x) - 0.34);
          seatRotation.set(0, -Math.atan(slope), 0);
          seatQuaternion.setFromEuler(seatRotation);
          seatScale.set(segmentEnd - segmentStart + 0.04, 0.22, 0.72);
          seatMatrix.compose(seatPosition, seatQuaternion, seatScale);
          riserMesh.setMatrixAt(index, seatMatrix);
          if (selected || hovered) seatColor.setHex(0xffd23f);
          else seatColor.setHex(sectionColor).multiplyScalar(0.34);
          riserMesh.setColorAt(index, seatColor);
          index += 1;
        }
      });
      riserMesh.instanceMatrix.needsUpdate = true;
      if (riserMesh.instanceColor) riserMesh.instanceColor.needsUpdate = true;
    }
  }, [seatPlacements, rows, sectionColor, selected, hovered, riserCount]);

  const pointerProps = interactive
    ? {
        onPointerOver: (event: { stopPropagation(): void }) => {
          event.stopPropagation();
          onHover(section.id);
          document.body.style.cursor = "pointer";
        },
        onPointerOut: () => {
          onHover(null);
          document.body.style.cursor = "default";
        },
        onClick: (event: { stopPropagation(): void }) => {
          event.stopPropagation();
          onSelect(section.id);
        },
      }
    : {};

  return (
    <group>
      <instancedMesh
        ref={risersRef}
        args={[riserGeometry, riserMaterial, riserCount]}
        frustumCulled={false}
        castShadow={qualityTier >= 2}
        {...pointerProps}
      />
      <instancedMesh
        ref={seatsRef}
        args={[seatGeometry, seatMaterial, seatPlacements.length]}
        visible={!(interactive && selected)}
        frustumCulled={false}
        castShadow={qualityTier >= 2}
        {...pointerProps}
      />
    </group>
  );
}

function buildAisleInstances(sections: EventSection[], geometries: Map<string, SectionArcGeometry>) {
  const rows = [...geometries.values()].map((section) => section.auditoriumRows ?? []);
  const rowCount = rows.length ? Math.min(...rows.map((sectionRows) => sectionRows.length)) : 0;
  const paths: BoxInstance[] = [];
  const lights: BoxInstance[] = [];
  if (rows.length < 2 || rowCount === 0) return { paths, lights };

  const sorted = sections
    .map((section) => geometries.get(section.id)?.auditoriumRows ?? [])
    .sort((a, b) => (a[0]?.leftX ?? 0) - (b[0]?.leftX ?? 0));
  for (let rowIndex = 0; rowIndex < rowCount; rowIndex += 1) {
    for (let index = 1; index < sorted.length; index += 1) {
      const leftRow = sorted[index - 1][rowIndex];
      const rightRow = sorted[index][rowIndex];
      if (!leftRow || !rightRow) continue;
      const aisleX = (leftRow.rightX + rightRow.leftX) / 2;
      const aisleZ = (rowZ(leftRow, leftRow.rightX) + rowZ(rightRow, rightRow.leftX)) / 2;
      const aisleY = (leftRow.y + rightRow.y) / 2;
      paths.push({ position: [aisleX, aisleY - 0.02, aisleZ], size: [1.82, 0.025, 0.84] });
      lights.push(
        { position: [leftRow.rightX - 0.1, leftRow.y + 0.04, aisleZ], size: [0.1, 0.08, 0.34] },
        { position: [rightRow.leftX + 0.1, rightRow.y + 0.04, aisleZ], size: [0.1, 0.08, 0.34] },
      );
    }
  }
  return { paths, lights };
}

/** Curved, raked seat rows and two metre aisles for all auditorium sections. */
export function AuditoriumSeating({
  sections,
  mode,
  selectedSectionId,
  onSelectSection,
  qualityTier,
  hoveredSectionId,
  onHoverSection,
}: {
  sections: EventSection[];
  mode: "backdrop" | "picker";
  selectedSectionId: string | null;
  onSelectSection(sectionId: string): void;
  qualityTier: QualityTier;
  hoveredSectionId: string | null;
  onHoverSection(sectionId: string | null): void;
}) {
  const layout = useVenueLayout(sections, "AUDITORIUM");
  const aisles = useMemo(
    () => buildAisleInstances(sections, layout.sections),
    [sections, layout],
  );

  return (
    <group>
      <BoxInstances instances={aisles.paths} color="#111a24" qualityTier={qualityTier} />
      <BoxInstances
        instances={aisles.lights}
        color="#ffd23f"
        emissive="#ffd23f"
        emissiveIntensity={0.3}
        qualityTier={qualityTier}
      />
      {sections
        .slice()
        .sort((a, b) => a.order - b.order)
        .map((section) => {
          const geometry = layout.sections.get(section.id);
          if (!geometry) return null;
          return (
            <SectionSeatBlock
              key={section.id}
              section={section}
              sections={sections}
              geometry={geometry}
              selected={selectedSectionId === section.id}
              hovered={hoveredSectionId === section.id}
              interactive={mode === "picker"}
              qualityTier={qualityTier}
              onSelect={onSelectSection}
              onHover={onHoverSection}
            />
          );
        })}
    </group>
  );
}
