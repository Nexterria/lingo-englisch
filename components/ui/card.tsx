import * as React from "react";

import { cn } from "@/lib/utils";

/** The one surface of the app. `as` keeps the HTML meaningful. */
export const Card = ({
  as: Tag = "div",
  className,
  ...props
}: React.HTMLAttributes<HTMLElement> & {
  as?: "div" | "section" | "article" | "li";
}) => (
  <Tag
    className={cn(
      "rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-card",
      className
    )}
    {...props}
  />
);

/** Classes for a card that is a link: it lifts a little and can be focused. */
export const cardLink =
  "block rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-card transition hover:border-brand-300 hover:bg-accent motion-safe:hover:-translate-y-0.5";
