import { useEffect, useState } from "react";

export function HeroSection() {
  const [visible, setVisible] = useState(() => !document.hidden);

  useEffect(() => {
    function updateVisibility() {
      setVisible(!document.hidden);
    }
    document.addEventListener("visibilitychange", updateVisibility);
    return () => document.removeEventListener("visibilitychange", updateVisibility);
  }, []);

  return (
    <section
      aria-labelledby="events-heading"
      className="venux-hero rounded-3xl border border-white/10 px-6 py-10 md:px-12 md:py-14"
    >
      <div
        aria-hidden="true"
        data-paused={!visible}
        className="venux-hero__glow"
      />
      <div className="relative z-10 max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-teal-300">
          Live starts here
        </p>
        <h1
          id="events-heading"
          className="venux-hero__title mt-4 text-4xl font-black tracking-tight text-white md:text-6xl"
        >
          Find your next live experience.
        </h1>
        <p className="mt-5 max-w-xl text-base leading-7 text-slate-300 md:text-lg">
          Discover the shows, games and performances worth being there for.
        </p>
      </div>
    </section>
  );
}
