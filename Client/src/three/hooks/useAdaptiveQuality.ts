import { create } from "zustand";
import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";

/**
 * Adaptive quality: tier 2 = full effects, tier 1 = reduced, tier 0 = minimal.
 * A monitor component inside the Canvas measures FPS and steps the tier down
 * (and cautiously back up) so weaker devices stay smooth.
 */

export type QualityTier = 0 | 1 | 2;

interface QualityState {
  tier: QualityTier;
  initialTier: QualityTier;
  setInitialTier(tier: QualityTier): void;
  setTier(tier: QualityTier): void;
}

function detectInitialTier(): QualityTier {
  if (typeof window === "undefined") return 2;
  const coarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
  const smallScreen = Math.min(window.innerWidth, window.innerHeight) < 700;
  const lowDpr = (window.devicePixelRatio || 1) < 1.5;
  if (coarsePointer || smallScreen) return 1;
  if (lowDpr) return 1;
  return 2;
}

export const useQualityStore = create<QualityState>((set, get) => ({
  tier: detectInitialTier(),
  initialTier: detectInitialTier(),
  setInitialTier: (initialTier) => {
    if (get().initialTier === initialTier) return;
    set({ initialTier, tier: Math.min(get().tier, initialTier) as QualityTier });
  },
  setTier: (tier) => set({ tier }),
}));

export function qualityDprRange(tier: QualityTier): [number, number] {
  if (tier >= 2) return [1, 2];
  if (tier === 1) return [1, 1.5];
  return [0.75, 1];
}

/** Rendered inside the Canvas; samples FPS and nudges the quality tier. */
export function QualityMonitor() {
  const frames = useRef(0);
  const windowStart = useRef(performance.now());
  const lastChange = useRef(performance.now());
  const setTier = useQualityStore((s) => s.setTier);
  const tier = useQualityStore((s) => s.tier);

  useEffect(() => {
    return () => {
      frames.current = 0;
    };
  }, []);

  useFrame(() => {
    frames.current += 1;
    const now = performance.now();
    const elapsed = now - windowStart.current;
    if (elapsed < 2000) return;
    const fps = (frames.current * 1000) / elapsed;
    frames.current = 0;
    windowStart.current = now;
    if (now - lastChange.current < 3000) return;
    if (fps < 26 && tier > 0) {
      setTier((tier - 1) as QualityTier);
      lastChange.current = now;
    } else if (fps < 42 && tier === 2) {
      setTier(1);
      lastChange.current = now;
    } else if (fps > 56 && tier < 2 && now - lastChange.current > 8000) {
      setTier((tier + 1) as QualityTier);
      lastChange.current = now;
    }
  });

  return null;
}

/** Convenience hook for components outside the Canvas. */
export function useAdaptiveQuality(): QualityTier {
  return useQualityStore((s) => s.tier);
}
