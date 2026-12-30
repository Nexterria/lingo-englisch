import type { ReactNode } from "react";

import Link from "next/link";

import { cn } from "@/lib/utils";

import { cardLink } from "./card";

/** A card that leads somewhere: sign, name, one line, something below. */
export const TileLink = ({
  href,
  emoji,
  title,
  text,
  badge,
  className,
  children,
}: {
  href: string;
  emoji: string;
  title: ReactNode;
  text?: ReactNode;
  badge?: ReactNode;
  className?: string;
  children?: ReactNode;
}) => (
  <Link href={href} className={cn(cardLink, "flex h-full items-start gap-4", className)}>
    <span aria-hidden className="text-3xl leading-none">
      {emoji}
    </span>
    <span className="min-w-0 flex-1">
      <span className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-extrabold leading-snug">{title}</span>
        {badge}
      </span>
      {text && (
        <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">
          {text}
        </span>
      )}
      {children}
    </span>
  </Link>
);

export const Section = ({
  title,
  note,
  children,
}: {
  title: ReactNode;
  note?: ReactNode;
  children: ReactNode;
}) => (
  <section className="mb-10">
    <h2 className="text-xl font-extrabold">{title}</h2>
    {note && <p className="text-sm text-muted-foreground">{note}</p>}
    <div className="mt-4">{children}</div>
  </section>
);
