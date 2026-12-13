import type { HTMLAttributes } from "react";

import { cn } from "./cn";

export function Skeleton({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn("rounded-brutal border-[3px] border-ink bg-disabled", className)}
      {...props}
    />
  );
}
