"use client";

import * as React from "react";

import * as ProgressPrimitive from "@radix-ui/react-progress";

import { cn } from "@/lib/utils";

const Progress = React.forwardRef<
  React.ElementRef<typeof ProgressPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof ProgressPrimitive.Root> & {
    indicatorClassName?: string;
  }
>(({ className, value, indicatorClassName, ...props }, ref) => (
  <ProgressPrimitive.Root
    ref={ref}
    // rounded, so a screen reader says the number
    value={Math.round(Math.min(Math.max(value || 0, 0), 100))}
    className={cn(
      "relative h-4 w-full overflow-hidden rounded-full bg-secondary/80",
      className
    )}
    {...props}
  >
    {/* width instead of translateX, so the bar also fills correctly in RTL */}
    <ProgressPrimitive.Indicator
      className={cn("h-full bg-lingo-primary transition-all", indicatorClassName)}
      style={{ width: `${Math.min(Math.max(value || 0, 0), 100)}%` }}
    />
  </ProgressPrimitive.Root>
));
Progress.displayName = ProgressPrimitive.Root.displayName;

export { Progress };
