import { describe, expect, it } from "vitest";

import { getAuditoriumLayout } from "./auditoriumLayout";

describe("getAuditoriumLayout", () => {
  it("is deterministic and rises away from the stage", () => {
    expect(getAuditoriumLayout()).toEqual(getAuditoriumLayout());
    const layout = getAuditoriumLayout();
    expect(layout.rows).toBeGreaterThan(4);
    expect(layout.seatsPerRow).toBeGreaterThan(8);
    expect(layout.stage.z).toBeLessThan(0);
  });
});
