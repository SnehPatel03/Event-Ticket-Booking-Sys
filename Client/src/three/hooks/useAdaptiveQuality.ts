import { useThree } from "@react-three/fiber";
import { useEffect, useState } from "react";

export function useAdaptiveQuality() {
  const { gl } = useThree();
  const [dpr, setDpr] = useState<[number, number]>([1, 2]);
  const [effects, setEffects] = useState(true);
  const [shadows, setShadows] = useState(true);

  useEffect(() => {
    let frames = 0;
    let elapsed = 0;
    let last = performance.now();
    let raf = 0;
    const sample = (now: number) => {
      frames += 1;
      elapsed += now - last;
      last = now;
      if (elapsed >= 1000) {
        const fps = (frames * 1000) / elapsed;
        if (fps < 40) {
          setDpr([1, 1]);
          setEffects(false);
          setShadows(false);
          gl.setPixelRatio(1);
        }
        frames = 0;
        elapsed = 0;
      }
      raf = requestAnimationFrame(sample);
    };
    raf = requestAnimationFrame(sample);
    return () => cancelAnimationFrame(raf);
  }, [gl]);

  return { dpr, effects, shadows };
}
