import type { ReactNode } from "react";

import { AuroraBackground } from "../../components/ui/AuroraBackground";

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="relative min-h-screen overflow-hidden bg-navy-950">
      <AuroraBackground />
      <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-navy-900/90 p-6 shadow-soft-glow backdrop-blur">
          <div className="mb-8 text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-teal-300">
              VenuX
            </p>
            <h1 className="mt-3 text-3xl font-black text-white">
              Enter the experience
            </h1>
          </div>
          {children}
        </div>
      </div>
    </main>
  );
}
