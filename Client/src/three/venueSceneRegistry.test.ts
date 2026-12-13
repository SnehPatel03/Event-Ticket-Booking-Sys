import { describe, expect, it } from "vitest";

import { getSceneForVenueType, inferVenueType } from "./venueSceneRegistry";

describe("venue scene registry", () => {
  it("maps venue types and uses stadium as the safe fallback", () => {
    expect(getSceneForVenueType("THEATRE")).toBe("THEATRE");
    expect(getSceneForVenueType("auditorium")).toBe("AUDITORIUM");
    expect(getSceneForVenueType("unknown")).toBe("STADIUM");
    expect(inferVenueType(undefined, "conference")).toBe("AUDITORIUM");
  });
});
