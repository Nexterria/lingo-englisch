import Image from "next/image";
import Link from "next/link";

import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

import { SidebarItem } from "./sidebar-item";

type SidebarProps = {
  className?: string;
};

export const Sidebar = ({ className }: SidebarProps) => {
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
          label={t.nav.quests}
          href="/quests"
          iconSrc="/quests.svg"
        />
        <SidebarItem label={t.nav.shop} href="/shop" iconSrc="/shop.svg" />
      </div>

      <div className="p-4">
        <Link
          href="/admin"
          className="text-sm text-muted-foreground hover:text-brand-600"
        >
          {t.nav.admin}
        </Link>
      </div>
    </div>
  );
};
