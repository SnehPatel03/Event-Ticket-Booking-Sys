import type { HTMLAttributes } from "react";

import { cn } from "./cn";

export type BadgeVariant =
  | "neutral"
  | "primary"
  | "available"
  | "highlight"
  | "info"
  | "danger"
  | "disabled";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const variants: Record<BadgeVariant, string> = {
  neutral: "bg-surface text-ink",
  primary: "bg-primary text-ink",
  available: "bg-available text-ink",
  highlight: "bg-highlight text-ink",
  info: "bg-info text-ink",
  danger: "bg-danger text-ink",
  disabled: "bg-disabled text-ink/70",
};

export function Badge({
  className,
  variant = "neutral",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex min-h-8 items-center rounded-brutal border-[3px] border-ink px-3 py-1 font-mono text-xs font-bold uppercase leading-4 tracking-wide",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
