import type { LabelHTMLAttributes } from "react";

import { cn } from "./cn";

export function Label({
  className,
  ...props
}: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("font-sans text-sm font-bold leading-6 text-ink", className)}
      {...props}
    />
  );
}
