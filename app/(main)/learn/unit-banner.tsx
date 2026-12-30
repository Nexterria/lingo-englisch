import { NotebookText } from "lucide-react";
import Link from "next/link";

import { MixedText } from "@/components/mixed-text";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { UnitTipsDialog } from "@/components/unit-tips-dialog";
import { unitTips } from "@/db/schema";
import { formatNumber, t } from "@/lib/i18n";

type UnitBannerProps = {
  title: string;
  description: string;
  level: string;
  href: string;
  done: number;
  total: number;
  tips: (typeof unitTips.$inferSelect)[];
};

export const UnitBanner = ({
  title,
  description,
  level,
  href,
  done,
  total,
  tips,
}: UnitBannerProps) => {
  return (
    <div
      className="rounded-2xl border border-border border-s-4 border-s-brand-500 bg-card p-5 shadow-card"
    >
      <div className="relative flex items-center justify-between gap-4">
        <div className="min-w-0 space-y-2">
          <div className="flex items-center gap-x-3">
            <span
              className="rounded-lg bg-lingo-primarySoft px-2 py-0.5 text-sm font-bold text-brand-700"
              title={t.learn.level}
              dir="ltr"
            >
              {level}
            </span>
            <h3 className="text-xl font-bold lg:text-2xl">
              <MixedText text={title} />
            </h3>
          </div>
          <p className="text-muted-foreground">
            <MixedText text={description} />
          </p>
          <div className="flex items-center gap-3 pt-1">
            <Progress
              value={(done / Math.max(total, 1)) * 100}
              aria-label={title}
              className="h-2 w-40"
            />
            <span className="text-sm text-muted-foreground">
              {t.learn.lessonsDone(formatNumber(done), formatNumber(total))}
            </span>
          </div>
        </div>

        {tips.length > 0 && <UnitTipsDialog tips={tips} />}

        <Button asChild className="hidden sm:flex">
          <Link href={href} prefetch={false}>
            <NotebookText className="h-5 w-5" aria-hidden />
            {t.learn.continue}
          </Link>
        </Button>
      </div>
    </div>
  );
};
