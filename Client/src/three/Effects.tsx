import { Bloom, DepthOfField, EffectComposer, Vignette } from "@react-three/postprocessing";

import type { QualityTier } from "./hooks/useAdaptiveQuality";

export interface EffectsProps {
  tier: QualityTier;
  seatView: boolean;
}

/**
 * Postprocessing stack: bloom for floodlights and selected seats, a vignette,
 * and a very light depth of field only in first-person seat view. Gated by the
 * adaptive quality tier.
 */
export function Effects({ tier, seatView }: EffectsProps) {
  if (tier <= 0) return null;
  return (
    <EffectComposer key={`${tier}-${seatView}`} enableNormalPass={false}>
      <Bloom mipmapBlur intensity={tier >= 2 ? 0.85 : 0.55} luminanceThreshold={0.42} luminanceSmoothing={0.3} />
      {seatView && tier >= 2 ? (
        <DepthOfField focusDistance={0.012} focalLength={0.045} bokehScale={1.8} />
      ) : (
        <></>
      )}
      <Vignette offset={0.2} darkness={0.62} />
    </EffectComposer>
  );
}
