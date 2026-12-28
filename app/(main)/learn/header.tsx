import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

type HeaderProps = {
  title: string;
};

export const Header = ({ title }: HeaderProps) => {
  return (
    <div className="sticky top-[50px] z-40 mb-5 flex items-center justify-between border-b-2 bg-white pb-3 pt-2 text-neutral-400 dark:border-border dark:bg-background">
      <Link href="/courses" prefetch aria-label={t.learn.back}>
        <Button size="sm" variant="ghost">
          <ArrowLeft className="h-5 w-5 stroke-2 text-neutral-400 rtl:rotate-180" />
        </Button>
      </Link>

      <h1 className="text-lg font-bold">{title}</h1>
      <div aria-hidden />
    </div>
  );
};
