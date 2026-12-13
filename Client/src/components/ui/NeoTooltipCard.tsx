import type { ReactNode } from "react";
import { cn } from "./cn";

/** Compact high contrast tooltip surface shared by venue and seat details. */
export function NeoTooltipCard({
  children,
  className,
  arrow = true,
}: {
  children: ReactNode;
  className?: string;
  arrow?: boolean;
}) {
  return (
    <div
      role="status"
      className={cn(
        "animate-[tooltip-in_120ms_ease-out] rounded-brutal border-[3px] border-ink bg-white px-3 py-2 text-ink shadow-brutal",
        className,
      )}
    >
      {children}
      {arrow && (
        <span
          aria-hidden="true"
          className="absolute -bottom-[7px] left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b-[3px] border-r-[3px] border-ink bg-white"
        />
      )}
    </div>
  );
}
