import { Bloom, DepthOfField, EffectComposer, Vignette } from "@react-three/postprocessing";

import type { VenueViewLevel } from "./types";

export function Effects({
  enabled,
  viewLevel,
}: {
  enabled: boolean;
  viewLevel: VenueViewLevel;
}) {
  if (!enabled) return null;
  return (
    <EffectComposer>
      <Bloom intensity={0.35} luminanceThreshold={0.7} mipmapBlur />
      <Vignette eskil={false} offset={0.25} darkness={viewLevel === "SEAT" ? 0.7 : 0.45} />
      {viewLevel === "SEAT" && <DepthOfField focusDistance={0.02} focalLength={0.02} bokehScale={1.2} />}
    </EffectComposer>
  );
}
