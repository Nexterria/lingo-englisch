import Image from "next/image";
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
          <Image src="/mascot.svg" alt="" height={40} width={40} />

          <h1 className="text-2xl font-extrabold tracking-wide text-brand-600">
            {t.appName}
          </h1>
        </div>
      </Link>

      <div className="flex flex-1 flex-col gap-y-2">
        <SidebarItem label={t.nav.learn} href="/learn" iconSrc="/learn.svg" />
        <SidebarItem
          label={t.nav.review}
          href="/review"
          emoji="🔁"
          badge={dueReviewCount}
        />
        <SidebarItem
          label={t.nav.quests}
          href="/quests"
          iconSrc="/quests.svg"
        />
        <SidebarItem label={t.nav.shop} href="/shop" iconSrc="/shop.svg" />
        <SidebarItem label={t.nav.words} href="/words" emoji="📖" />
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
