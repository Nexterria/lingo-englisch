import Link from "next/link";

import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { getDueReviewCount } from "@/db/queries";

import { SidebarItem } from "./sidebar-item";
import { StreakDisplay } from "./streak-display";
import { ThemeToggle } from "./theme-toggle";

type SidebarProps = {
  className?: string;
};

export const Sidebar = async ({ className }: SidebarProps) => {
  const dueReviewCount = await getDueReviewCount();

  return (
    <div
      className={cn(
        "start-0 top-0 flex h-full flex-col border-e-2 px-4 lg:fixed lg:w-[256px]",
        className
      )}
    >
      <Link href="/learn" prefetch>
        <div className="flex items-center gap-x-3 pb-7 ps-4 pt-8">
          <span
            aria-hidden
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-brand-200 bg-brand-50 text-lg font-black text-brand-700 dark:border-brand-500 dark:bg-brand-50/20 dark:text-brand-200"
          >
            L
          </span>

          <h1 className="text-2xl font-extrabold tracking-wide text-brand-700 dark:text-brand-200">
            {t.appName}
          </h1>
        </div>
      </Link>

      <div className="flex flex-1 flex-col gap-y-2">
        <SidebarItem label={t.nav.learn} href="/learn" iconSrc="/learn.svg" />
        <SidebarItem
          label={t.nav.grammar}
          href="/grammar"
          iconSrc="/grammar.svg"
        />
        <SidebarItem label={t.nav.vocab} href="/vocab" emoji="🃏" />
        <SidebarItem
          label={t.nav.review}
          href="/review"
          iconSrc="/review.svg"
          badge={dueReviewCount}
        />
        <SidebarItem
          label={t.nav.quests}
          href="/quests"
          iconSrc="/quests.svg"
        />
        <SidebarItem label={t.nav.shop} href="/shop" iconSrc="/shop.svg" />
        <SidebarItem label={t.nav.words} href="/words" iconSrc="/words.svg" />
        <SidebarItem label={t.nav.chat} href="/chat" emoji="💬" />
      </div>

      <div className="flex flex-col gap-1 p-4 text-sm text-muted-foreground">
        <div className="mb-2 flex items-center justify-between">
          <span>{t.quests.streak}</span>
          <StreakDisplay />
        </div>
        <div className="mb-2 flex items-center justify-between">
          <span>{t.nav.theme}</span>
          <ThemeToggle />
        </div>
        <Link href="/sources" className="hover:text-brand-600">
          {t.nav.sources}
        </Link>
        <Link href="/settings" className="hover:text-brand-600">
          {t.nav.settings}
        </Link>
        <Link href="/admin" className="hover:text-brand-600">
          {t.nav.admin}
        </Link>
      </div>
    </div>
  );
};
