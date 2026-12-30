import Link from "next/link";

import { t } from "@/lib/i18n";

import { StreakDisplay } from "./streak-display";
import { ThemeToggle } from "./theme-toggle";

/**
 * Top bar on every screen size. Navigation is the round quick menu
 * (SpeedDial) at the left edge; the old sidebar is gone.
 */
export const MobileHeader = () => {
  return (
    <nav className="fixed top-0 z-50 flex h-14 w-full items-center border-b border-border bg-card/95 px-4 backdrop-blur">
      <Link
        href="/learn"
        className="inline-flex min-h-11 items-center text-xl font-extrabold text-brand-600"
        prefetch
      >
        {t.appName}
      </Link>
      <div className="ms-auto flex items-center gap-2">
        <StreakDisplay />
        <ThemeToggle className="text-foreground hover:bg-accent" />
      </div>
    </nav>
  );
};
