import Link from "next/link";

import { t } from "@/lib/i18n";
import { ThemeToggle } from "@/components/theme-toggle";

export const Header = () => {
  return (
    <header className="h-20 w-full border-b-2 border-slate-200 px-4 dark:border-border">
      <div className="mx-auto flex h-full items-center justify-between lg:max-w-screen-lg">
        <Link
          href="/"
          prefetch
          className="flex items-center gap-x-3 pb-7 ps-4 pt-8"
        >
          <span
            aria-hidden
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-brand-200 bg-brand-50 text-lg font-black text-brand-700 dark:border-brand-500 dark:bg-brand-50/20 dark:text-brand-200"
          >
            L
          </span>

          <h1 className="text-2xl font-extrabold tracking-wide text-brand-700 dark:text-brand-200">
            {t.appName}
          </h1>
        </Link>
        <ThemeToggle />
      </div>
    </header>
  );
};
