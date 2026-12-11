import { X } from "lucide-react";
import Image from "next/image";

import { Progress } from "@/components/ui/progress";
import { formatNumber, t } from "@/lib/i18n";
import { useExitModal } from "@/store/use-exit-modal";

type HeaderProps = {
  hearts: number;
  points: number;
  percentage: number;
  heartEffect?: "gain" | "loss" | null;
  xpBurst?: number | null;
};

export const Header = ({
  hearts,
  points,
  percentage,
  heartEffect,
  xpBurst,
}: HeaderProps) => {
  const { open } = useExitModal();
  const heartClass =
    heartEffect === "gain"
      ? "motion-safe:animate-pulse-success"
      : heartEffect === "loss"
        ? "motion-safe:animate-pulse-danger"
        : "";

  return (
    <header className="mx-auto flex w-full max-w-[1140px] items-center justify-between gap-x-7 px-10 pt-[20px] lg:pt-[50px]">
      <X
        onClick={open}
        className="cursor-pointer text-slate-500 transition hover:opacity-75"
      />

      <Progress value={percentage} />

      <div className="flex items-center gap-3">
        <div className="relative flex items-center rounded-full border-2 border-amber-300 bg-amber-50 px-3 py-1 font-bold text-amber-700 dark:border-amber-500/60 dark:bg-amber-500/10 dark:text-amber-200">
          <Image
            src="/points.svg"
            height={22}
            width={22}
            alt={t.progress.points}
            className="me-1"
          />
          {formatNumber(points)}
          {xpBurst ? (
            <span className="pointer-events-none absolute -top-5 end-0 rounded-full bg-lingo-goldSoft px-2 py-0.5 text-xs font-extrabold text-lingo-gold motion-safe:animate-float-up">
              +{formatNumber(xpBurst)}
            </span>
          ) : null}
        </div>

        <div
          className={`flex items-center rounded-full border-2 border-rose-300 bg-rose-50 px-3 py-1 font-bold text-rose-600 dark:border-rose-500/60 dark:bg-rose-500/10 dark:text-rose-200 ${heartClass}`}
        >
          <Image
            src="/heart.svg"
            height={22}
            width={22}
            alt={t.progress.hearts}
            className="me-1"
          />
          {formatNumber(hearts)}
        </div>
      </div>
    </header>
  );
};
