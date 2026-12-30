import * as React from "react";

import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * One button for the whole app. `primary` is the next step (one per view),
 * `default` everything else, `ghost` for quiet actions. The lower edge is a
 * little thicker, so a button is always recognised as one.
 */
const edge =
  "border border-b-[3px] motion-safe:active:translate-y-[2px] active:border-b";
const outline = "border-border bg-card hover:bg-accent";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-[0.95rem] font-bold transition disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: `${edge} ${outline} text-foreground`,
        primary: `${edge} border-lingo-primaryPressed bg-lingo-primary text-white hover:brightness-110`,
        primaryOutline: `${edge} ${outline} text-brand-600`,
        secondary: `${edge} border-lingo-primaryPressed bg-lingo-primary text-white hover:brightness-110`,
        secondaryOutline: `${edge} ${outline} text-brand-600`,
        danger: `${edge} border-destructive bg-destructive text-white hover:brightness-110`,
        dangerOutline: `${edge} ${outline} text-lingo-danger`,
        super: `${edge} border-lingo-gold bg-lingo-goldSoft text-lingo-goldForeground hover:brightness-105`,
        superOutline: `${edge} ${outline} text-lingo-goldForeground`,
        locked: `${edge} border-border bg-muted text-muted-foreground`,
        ghost:
          "border border-transparent bg-transparent text-muted-foreground hover:bg-accent hover:text-foreground",
        sidebar:
          "border border-transparent bg-transparent text-muted-foreground hover:bg-accent",
        sidebarOutline: "border border-brand-300 bg-brand-50 text-brand-700",
      },
      size: {
        default: "h-12 px-5 py-2",
        sm: "h-11 px-4 text-sm",
        lg: "h-14 px-8 text-base",
        icon: "h-11 w-11",

        // custom
        rounded: "rounded-full p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
