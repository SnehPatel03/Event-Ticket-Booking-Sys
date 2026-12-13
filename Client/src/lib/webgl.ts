/** One-shot WebGL capability probe (memoised). */
let cachedResult: boolean | null = null;

export function hasWebGlSupport(): boolean {
  if (cachedResult !== null) return cachedResult;
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    cachedResult = !!(
      canvas.getContext("webgl2") ??
      canvas.getContext("webgl") ??
      canvas.getContext("experimental-webgl")
    );
  } catch {
    cachedResult = false;
  }
  return cachedResult;
}
