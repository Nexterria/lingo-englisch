import Image from "next/image";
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
          <Image src="/mascot.svg" alt="" height={40} width={40} />

          <h1 className="text-2xl font-extrabold tracking-wide text-brand-600">
            {t.appName}
          </h1>
        </Link>
        <ThemeToggle />
      </div>
    </header>
  );
};
