import { describe, expect, it } from "vitest";

import { useSectionLayout } from "./useSectionLayout";

const sections = [
  { id: "c", name: "C", order: 3 },
  { id: "a", name: "A", order: 1 },
  { id: "b", name: "B", order: 2 },
];

describe("useSectionLayout", () => {
  it("is deterministic and returns one layout per section in order", () => {
    const first = useSectionLayout(sections, "STADIUM");
    const second = useSectionLayout(sections, "STADIUM");
    expect(first).toEqual(second);
    expect(first.map((section) => section.id)).toEqual(["a", "b", "c"]);
  });

  it("does not overlap stadium section positions", () => {
    const layout = useSectionLayout(
      Array.from({ length: 8 }, (_, index) => ({
        id: `s-${index}`,
        name: String(index),
        order: index,
      })),
      "STADIUM",
    );
    expect(new Set(layout.map(({ position }) => position.join(","))).size).toBe(8);
  });

  it("separates auditorium blocks into a rising grid", () => {
    const layout = useSectionLayout(sections, "AUDITORIUM");
    expect(layout).toHaveLength(sections.length);
    expect(new Set(layout.map(({ position }) => position.join(","))).size).toBe(3);
    expect(layout[0].position[1]).toBeLessThan(layout[2].position[1]);
  });
});
