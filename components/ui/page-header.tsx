import type { ReactNode } from "react";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";

/** Every page starts the same way: where am I, what is this, way back. */
export const PageHeader = ({
  title,
  subtitle,
  back,
  aside,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  back?: { href: string; label: string };
  aside?: ReactNode;
}) => (
  <header className="mb-6">
    {back && (
      <Link
        href={back.href}
        className="-ms-2 mb-2 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-bold text-brand-600 hover:bg-accent"
      >
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />
        {back.label}
      </Link>
    )}
    <div className="flex flex-wrap items-start justify-between gap-3">
      <h1 className="text-2xl font-extrabold leading-tight sm:text-3xl">
        {title}
      </h1>
      {aside}
    </div>
    {subtitle && (
      <p className="mt-2 max-w-prose text-muted-foreground">{subtitle}</p>
    )}
  </header>
);

/** Same width and padding on every page. */
export const Page = ({ children }: { children: ReactNode }) => (
  <div className="mx-auto w-full max-w-[960px] px-4 pb-24 sm:px-6">
    {children}
  </div>
);
