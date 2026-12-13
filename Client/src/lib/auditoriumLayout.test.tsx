import { render, renderHook, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { EventSection } from "../features/events/types";
import { AuditoriumScene } from "../three/scenes/AuditoriumScene";
import { useVenueLayout } from "../three/hooks/useSectionLayout";
import { layoutSectionSeats, overviewCamera, sectionCameraPlacement } from "./venueGeometry";

vi.mock("@react-three/drei", () => ({
  Html: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock("../three/scenes/AuditoriumHall", () => ({ AuditoriumHall: () => null }));
vi.mock("../three/scenes/AuditoriumSeating", () => ({ AuditoriumSeating: () => null }));
vi.mock("../three/scenes/AuditoriumStage", () => ({ AuditoriumStage: () => null }));

function makeSections(count: number): EventSection[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `aud-section-${index + 1}`,
    name: index === Math.floor(count / 2) ? "Centre" : `Section ${index + 1}`,
    order: index + 1,
    cameraPosition: { x: 0, y: 0, z: 0 },
    cameraTarget: { x: 0, y: 0, z: 0 },
    priceFrom: 1200 + index * 300,
  }));
}

describe("auditorium section layout", () => {
  it("is deterministic and returns one block for every API section", () => {
    const sections = makeSections(3);
    const first = renderHook(() => useVenueLayout(sections, "AUDITORIUM")).result.current;
    const second = renderHook(() => useVenueLayout(sections, "AUDITORIUM")).result.current;

    expect([...first.sections.entries()]).toEqual([...second.sections.entries()]);
    expect(first.sections.size).toBe(sections.length);
  });

  it("keeps separate blocks and 2m aisles between neighboring sections", () => {
    const layout = renderHook(() => useVenueLayout(makeSections(3), "AUDITORIUM")).result.current;
    const rowsByIndex = [...layout.sections.values()].map((section) => section.auditoriumRows ?? []);
    const rowCount = Math.min(...rowsByIndex.map((rows) => rows.length));

    for (let rowIndex = 0; rowIndex < rowCount; rowIndex += 1) {
      const rowBlocks = rowsByIndex
        .map((rows) => rows[rowIndex])
        .sort((a, b) => a.leftX - b.leftX);
      for (let index = 1; index < rowBlocks.length; index += 1) {
        expect(rowBlocks[index].leftX - rowBlocks[index - 1].rightX).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it("keeps every row within the hall and raises rows toward the back", () => {
    const layout = renderHook(() => useVenueLayout(makeSections(3), "AUDITORIUM")).result.current;

    layout.sections.forEach((section) => {
      const rows = section.auditoriumRows ?? [];
      expect(rows.length).toBeGreaterThanOrEqual(14);
      expect(rows.length).toBeLessThanOrEqual(18);
      rows.forEach((row, index) => {
        expect(row.leftX).toBeGreaterThanOrEqual(-22);
        expect(row.rightX).toBeLessThanOrEqual(22);
        expect(row.centerZ).toBeGreaterThanOrEqual(-28);
        expect(row.centerZ).toBeLessThanOrEqual(28);
        expect(row.y).toBeLessThanOrEqual(16);
        if (index > 0) {
          expect(row.radius).toBeGreaterThan(rows[index - 1].radius);
          expect(row.y - rows[index - 1].y).toBeCloseTo(0.35, 4);
        }
      });
    });
  });

  it("places generated assigned seats on their configured rows", () => {
    const section = renderHook(() =>
      useVenueLayout(makeSections(3), "AUDITORIUM"),
    ).result.current.sections.get("aud-section-1")!;
    const rows = section.auditoriumRows ?? [];
    const seats = layoutSectionSeats(section);
    let offset = 0;

    rows.forEach((row) => {
      for (let index = 0; index < row.seatsPerRow; index += 1) {
        const seat = seats[offset + index];
        expect(seat.y).toBeCloseTo(row.y, 5);
        const normalizedX = (seat.x - (row.leftX + row.rightX) / 2) / ((row.rightX - row.leftX) / 2);
        expect(seat.z).toBeCloseTo(row.centerZ + row.bow * normalizedX ** 2, 5);
        expect(seat.x).toBeGreaterThanOrEqual(row.leftX);
        expect(seat.x).toBeLessThanOrEqual(row.rightX);
      }
      offset += row.seatsPerRow;
    });
    expect(offset).toBe(seats.length);
  });

  it("frames section views from inside behind the rows, facing the stage", () => {
    const section = renderHook(() =>
      useVenueLayout(makeSections(3), "AUDITORIUM"),
    ).result.current.sections.get("aud-section-1")!;
    const lastRow = section.auditoriumRows!.at(-1)!;
    const camera = sectionCameraPlacement(section);

    expect(camera.position.z).toBeGreaterThan(lastRow.centerZ);
    expect(camera.position.z).toBeLessThan(28);
    expect(camera.target.z).toBeLessThan(camera.position.z);
    expect(camera.target.x).toBe(0);
    expect(camera.target.z).toBe(-20.5);
  });

  it("keeps the overview camera inside the hall", () => {
    const camera = overviewCamera("AUDITORIUM");

    expect(camera.position.z).toBeLessThan(28);
    expect(camera.position.y).toBeLessThan(16);
    expect(camera.position.z).toBeGreaterThan(camera.target.z);
  });
});

describe("AuditoriumScene smoke", () => {
  it.each([1, 3, 5])("mounts for %i sections", (count) => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const consoleWarn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { container } = render(
      <AuditoriumScene
        sections={makeSections(count)}
        venueType="AUDITORIUM"
        mode="picker"
        selectedSectionId={null}
        onSelectSection={() => {}}
        showLabels={false}
      />,
    );

    expect(container.querySelector("group")).toBeTruthy();
    consoleError.mockRestore();
    consoleWarn.mockRestore();
  });
});
