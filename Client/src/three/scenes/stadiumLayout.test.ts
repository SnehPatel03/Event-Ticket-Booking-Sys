import { describe, expect, it } from "vitest";

import { getStadiumLayout } from "./stadiumLayout";

describe("getStadiumLayout", () => {
  it("is deterministic and includes a striped pitch, bowl tiers and floodlights", () => {
    expect(getStadiumLayout()).toEqual(getStadiumLayout());
    const layout = getStadiumLayout();
    expect(layout.stripes).toHaveLength(9);
    expect(layout.tiers).toHaveLength(3);
    expect(layout.floodlights).toHaveLength(4);
    expect(layout.pitch.width).toBeGreaterThan(layout.pitch.depth);
  });
});
