import type { ReactNode } from "react";

import { Navbar } from "./Navbar";

export function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-navy-950">
      <Navbar />
      {children}
    </div>
  );
}
