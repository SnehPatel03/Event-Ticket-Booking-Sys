import { forwardRef } from "react";
import type { InputHTMLAttributes } from "react";

import { cn } from "./cn";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return (
      <input
        ref={ref}
        className={cn(
          "min-h-12 w-full rounded-brutal border-[3px] border-ink bg-surface px-4 py-3 font-sans text-base text-ink placeholder:text-ink/50 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ink disabled:cursor-not-allowed disabled:bg-disabled disabled:text-ink/60 aria-invalid:border-danger",
          className,
        )}
        {...props}
      />
    );
  },
);
