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
  icon: string | null;
  href: string;
  done: number;
  total: number;
  tips: (typeof unitTips.$inferSelect)[];
};

export const UnitBanner = ({
  title,
  description,
  level,
  icon,
  href,
  done,
  total,
  tips,
}: UnitBannerProps) => {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 p-5 text-white shadow-md">
      {icon && (
        <span
          aria-hidden
          className="pointer-events-none absolute -bottom-4 end-2 select-none text-[96px] leading-none opacity-20"
        >
          {icon}
        </span>
      )}

      <div className="relative flex items-center justify-between gap-4">
        <div className="min-w-0 space-y-2">
          <div className="flex items-center gap-x-3">
            <span
              className="rounded-lg bg-white/20 px-2 py-0.5 text-sm font-bold"
              title={t.learn.level}
              dir="ltr"
            >
              {level}
            </span>
            {icon && <span className="text-2xl">{icon}</span>}
            <h3 className="text-xl font-bold lg:text-2xl">
              <MixedText text={title} />
            </h3>
          </div>
          <p className="text-base opacity-90">
            <MixedText text={description} />
          </p>
          <div className="flex items-center gap-3 pt-1">
            <Progress
              value={(done / Math.max(total, 1)) * 100}
              className="h-2 w-40 bg-white/25"
              indicatorClassName="bg-white"
            />
            <span className="text-xs font-semibold opacity-90">
              {t.learn.lessonsDone(formatNumber(done), formatNumber(total))}
            </span>
          </div>
        </div>

        {tips.length > 0 && <UnitTipsDialog tips={tips} />}

        <Link href={href} prefetch={false}>
          <Button
            size="lg"
            variant="secondary"
            className="hidden border-2 border-b-4 active:border-b-2 xl:flex"
          >
            <NotebookText className="me-2" />
            {t.learn.continue}
          </Button>
        </Link>
      </div>
    </div>
  );
};
