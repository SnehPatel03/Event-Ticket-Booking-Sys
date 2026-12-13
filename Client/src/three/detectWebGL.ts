export function detectWebGL(
  createElement: typeof document.createElement = (tag: string) =>
    document.createElement(tag as keyof HTMLElementTagNameMap),
): boolean {
  try {
    const canvas = createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}
