import { useRef, type ReactNode } from "react";

import { usePrefersReducedMotion } from "../../lib/gsap";

/**
 * React-Bits-style 3D tilt on hover (2D effect only). Disabled for
 * prefers-reduced-motion.
 */
export function TiltedCard({
  children,
  maxTilt = 10,
  className = "",
}: {
  children: ReactNode;
  maxTilt?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  const handleMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const element = ref.current;
    if (!element || reducedMotion) return;
    const rect = element.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    element.style.transform = `perspective(900px) rotateX(${(-py * maxTilt).toFixed(2)}deg) rotateY(${(px * maxTilt).toFixed(2)}deg)`;
    element.style.setProperty("--glare-x", `${(px + 0.5) * 100}%`);
    element.style.setProperty("--glare-y", `${(py + 0.5) * 100}%`);
  };

  const handleLeave = () => {
    const element = ref.current;
    if (!element) return;
    element.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg)";
  };

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`relative transition-transform duration-200 ease-out will-change-transform ${className}`}
      style={{ transformStyle: "preserve-3d" }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] opacity-0 transition-opacity duration-300 hover:opacity-100"
        style={{
          background:
            "radial-gradient(circle at var(--glare-x, 50%) var(--glare-y, 50%), rgba(94,234,212,0.12), transparent 55%)",
        }}
      />
      {children}
    </div>
  );
}
