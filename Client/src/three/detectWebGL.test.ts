import { describe, expect, it, vi } from "vitest";

import { detectWebGL } from "./detectWebGL";

describe("detectWebGL", () => {
  it("returns false when the canvas cannot create a WebGL context", () => {
    const createElement = vi.fn().mockReturnValue({
      getContext: () => null,
    });
    expect(detectWebGL(createElement as unknown as typeof document.createElement)).toBe(false);
  });

  it("returns true when webgl2 is available", () => {
    const createElement = vi.fn().mockReturnValue({
      getContext: (type: string) => (type === "webgl2" ? {} : null),
    });
    expect(detectWebGL(createElement as unknown as typeof document.createElement)).toBe(true);
  });
});
