import type { ReactNode } from "react";

import { Card } from "../../components/ui/VxCard";

export function AuthLayout({
  children,
  title,
  description,
}: {
  children: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-4 py-12 text-ink">
      <div className="w-full max-w-md">
        <Card className="gap-6 p-6 sm:p-8">
          <header className="flex flex-col gap-3">
            <p className="w-fit border-2 border-ink bg-primary px-2 py-1 font-mono text-xs font-bold uppercase tracking-wide">
              VenuX / Member access
            </p>
            <h1 className="text-3xl font-black leading-tight tracking-tight text-balance">
              {title}
            </h1>
            <p className="text-sm leading-relaxed text-ink/70">{description}</p>
          </header>
          {children}
        </Card>
      </div>
    </main>
  );
}
