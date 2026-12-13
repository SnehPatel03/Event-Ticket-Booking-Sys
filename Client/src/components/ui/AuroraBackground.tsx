export function AuroraBackground() {
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${
        reducedMotion ? "" : "motion-safe:animate-pulse"
      }`}
    >
      <div className="absolute -left-24 top-1/4 h-72 w-72 rounded-full bg-teal-400/20 blur-3xl" />
      <div className="absolute -right-24 top-1/3 h-80 w-80 rounded-full bg-amber-400/15 blur-3xl" />
    </div>
  );
}
