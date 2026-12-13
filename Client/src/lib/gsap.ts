import gsap from "gsap";

export { gsap };

export function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function killTimeline(timeline: gsap.core.Timeline | null | undefined) {
  timeline?.kill();
}
