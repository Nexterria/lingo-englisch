import { X } from "lucide-react";
import Image from "next/image";

import { Progress } from "@/components/ui/progress";
import { formatNumber, t } from "@/lib/i18n";
import { p } from "@/lib/i18n/practice";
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
    <header className="mx-auto flex w-full max-w-[1140px] items-center justify-between gap-x-3 px-4 pt-3 sm:gap-x-7 lg:px-10 lg:pt-8">
      <button
        type="button"
        onClick={open}
        aria-label={p.practice.quit}
        className="-ms-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-accent"
      >
        <X className="h-7 w-7" aria-hidden />
      </button>

      <Progress value={percentage} aria-label={p.practice.title} className="h-3" />

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <div className="relative flex items-center rounded-full border border-lingo-gold bg-lingo-goldSoft px-3 py-1 font-bold text-lingo-goldForeground">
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
          className={`flex items-center rounded-full border border-lingo-danger bg-lingo-dangerSoft px-3 py-1 font-bold text-lingo-dangerForeground ${heartClass}`}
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
