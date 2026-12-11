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

const LEVEL_COLORS: Record<
  string,
  { wrapper: string; badge: string; progress: string }
> = {
  A1: {
    wrapper: "from-emerald-500 to-emerald-600",
    badge: "bg-emerald-100 text-emerald-800",
    progress: "bg-emerald-200",
  },
  A2: {
    wrapper: "from-sky-500 to-sky-600",
    badge: "bg-sky-100 text-sky-800",
    progress: "bg-sky-200",
  },
  B1: {
    wrapper: "from-indigo-500 to-indigo-600",
    badge: "bg-indigo-100 text-indigo-800",
    progress: "bg-indigo-200",
  },
  B2: {
    wrapper: "from-violet-500 to-violet-600",
    badge: "bg-violet-100 text-violet-800",
    progress: "bg-violet-200",
  },
  C1: {
    wrapper: "from-amber-500 to-amber-600",
    badge: "bg-amber-100 text-amber-900",
    progress: "bg-amber-200",
  },
  C2: {
    wrapper: "from-rose-500 to-rose-600",
    badge: "bg-rose-100 text-rose-800",
    progress: "bg-rose-200",
  },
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
  const colors = LEVEL_COLORS[level] ?? LEVEL_COLORS.A1;

  return (
    <div
      className={`relative overflow-hidden rounded-2xl bg-gradient-to-br p-5 text-white shadow-md ${colors.wrapper}`}
    >
      <div className="relative flex items-center justify-between gap-4">
        <div className="min-w-0 space-y-2">
          <div className="flex items-center gap-x-3">
            <span
              className={`rounded-lg px-2 py-0.5 text-sm font-bold ${colors.badge}`}
              title={t.learn.level}
              dir="ltr"
            >
              {level}
            </span>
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
              className={`h-2 w-40 ${colors.progress}`}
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
