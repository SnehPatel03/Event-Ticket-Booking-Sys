import { describe, expect, it } from "vitest";

import { getTheatreLayout } from "./theatreLayout";

describe("getTheatreLayout", () => {
  it("is deterministic and includes a proscenium, stalls and boxes", () => {
    expect(getTheatreLayout()).toEqual(getTheatreLayout());
    const layout = getTheatreLayout();
    expect(layout.stallsTiers).toBe(3);
    expect(layout.boxes).toHaveLength(2);
    expect(layout.proscenium.z).toBeLessThan(0);
  });
});
