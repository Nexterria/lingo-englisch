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
    <nav className="fixed top-0 z-50 flex h-[50px] w-full items-center border-b border-brand-600 bg-brand-500 px-4">
      <Link
        href="/learn"
        className="text-xl font-extrabold tracking-wide text-white"
        prefetch
      >
        {t.appName}
      </Link>
      <div className="ms-auto flex items-center gap-2">
        <StreakDisplay />
        <ThemeToggle className="text-white hover:bg-white/10 hover:text-white dark:text-white" />
      </div>
    </nav>
  );
};
