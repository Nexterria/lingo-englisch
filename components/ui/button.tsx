import * as React from "react";

import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-2xl text-sm font-bold ring-offset-background transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 uppercase tracking-wide",
  {
    variants: {
      variant: {
        default:
          "border-2 border-b-[5px] border-slate-300 bg-white text-slate-700 hover:bg-slate-50 active:translate-y-[1px] active:border-b-4 dark:border-border dark:bg-card dark:text-card-foreground dark:hover:bg-accent",

        // custom
        locked:
          "border-2 border-b-[5px] border-slate-400 bg-slate-200 text-slate-500 hover:bg-slate-200 active:border-b-4 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-300",

        primary:
          "border-2 border-b-[5px] border-lingo-primaryPressed bg-lingo-primary text-lingo-primaryForeground hover:brightness-105 active:translate-y-[1px] active:border-b-4",
        primaryOutline:
          "border-2 border-b-[5px] border-brand-300 bg-white text-brand-600 hover:bg-brand-50 active:border-b-4 dark:border-brand-500 dark:bg-card dark:text-brand-200 dark:hover:bg-accent",

        secondary:
          "border-2 border-b-[5px] border-brand-600 bg-brand-500 text-white hover:brightness-105 active:translate-y-[1px] active:border-b-4",
        secondaryOutline:
          "border-2 border-b-[5px] border-brand-300 bg-white text-brand-600 hover:bg-brand-50 active:border-b-4 dark:border-brand-500 dark:bg-card dark:text-brand-200 dark:hover:bg-accent",

        danger:
          "border-2 border-b-[5px] border-lingo-danger bg-lingo-danger text-white hover:brightness-105 active:translate-y-[1px] active:border-b-4",
        dangerOutline:
          "border-2 border-b-[5px] border-lingo-danger bg-white text-lingo-danger hover:bg-lingo-dangerSoft active:border-b-4 dark:bg-card",

        super:
          "border-2 border-b-[5px] border-lingo-gold bg-lingo-gold text-lingo-goldForeground hover:brightness-105 active:translate-y-[1px] active:border-b-4",
        superOutline:
          "border-2 border-b-[5px] border-lingo-gold bg-white text-lingo-gold hover:bg-lingo-goldSoft active:border-b-4 dark:bg-card",

        ghost:
          "border border-transparent bg-transparent text-slate-600 hover:bg-slate-100 dark:text-muted-foreground dark:hover:bg-accent",

        sidebar:
          "border-2 border-transparent bg-transparent text-slate-600 hover:bg-slate-100 transition-none dark:text-muted-foreground dark:hover:bg-accent",
        sidebarOutline:
          "border-2 border-brand-300 bg-brand-50 text-brand-700 hover:bg-brand-100 transition-none dark:border-brand-500 dark:bg-brand-50/20 dark:text-brand-200",
      },
      size: {
        default: "h-12 px-5 py-2",
        sm: "h-10 px-4",
        lg: "h-14 px-9",
        icon: "h-10 w-10",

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
