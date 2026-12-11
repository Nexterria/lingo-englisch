"use client";

import { Check, Crown, Lock, Star } from "lucide-react";
import Link from "next/link";
import { CircularProgressbarWithChildren } from "react-circular-progressbar";

import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

import "react-circular-progressbar/dist/styles.css";

type LessonButtonProps = {
  id: number;
  title: string;
  index: number;
  totalCount: number;
  current?: boolean;
  completed?: boolean;
  locked?: boolean;
  percentage: number;
};

/**
 * A lesson on the learning path. Every lesson can be opened at any time;
 * finished lessons show a check mark, the next lesson a progress ring.
 */
export const LessonButton = ({
  id,
  title,
  index,
  totalCount,
  current,
  completed,
  locked,
  percentage,
}: LessonButtonProps) => {
  const cycleLength = 8;
  const cycleIndex = index % cycleLength;

  let indentationLevel;

  if (cycleIndex <= 2) indentationLevel = cycleIndex;
  else if (cycleIndex <= 4) indentationLevel = 4 - cycleIndex;
  else if (cycleIndex <= 6) indentationLevel = 4 - cycleIndex;
  else indentationLevel = cycleIndex - 8;

  const rightPosition = indentationLevel * 40;

  const isFirst = index === 0;
  const isLast = index === totalCount;
  const Icon = locked ? Lock : completed ? Check : isLast ? Crown : Star;

  const button = (
    <Button
      size="rounded"
      variant={locked ? "locked" : completed || current ? "secondary" : "default"}
      className="h-[70px] w-[70px] border-b-8"
    >
      <Icon
        className={cn(
          "h-10 w-10",
          locked
            ? "fill-none stroke-[3] text-slate-400"
            : completed || current
            ? "fill-primary-foreground text-primary-foreground"
            : "fill-neutral-400 stroke-neutral-400 text-neutral-400",
          completed && "fill-none stroke-[4]"
        )}
      />
    </Button>
  );

  const content = (
    <div
      className="group relative"
      style={{
        right: `${rightPosition}px`,
        marginTop: isFirst && current ? 60 : 24,
      }}
      aria-disabled={locked}
    >
      {current ? (
        <div
          id="current-lesson"
          className="relative h-[102px] w-[102px] scroll-mt-40"
        >
          <div className="absolute -top-6 start-2.5 z-10 rounded-xl border-2 bg-white px-3 py-2.5 font-bold uppercase tracking-wide text-brand-500 motion-safe:animate-bounce">
            {t.learn.start}
            <div
              className="absolute -bottom-2 left-1/2 h-0 w-0 -translate-x-1/2 transform border-x-8 border-t-8 border-x-transparent"
              aria-hidden
            />
          </div>
          <CircularProgressbarWithChildren
            value={Number.isNaN(percentage) ? 0 : percentage}
            styles={{
              path: { stroke: "hsl(var(--lingo-primary))" },
              trail: { stroke: "hsl(var(--border))" },
            }}
          >
            {button}
          </CircularProgressbarWithChildren>
        </div>
      ) : (
        button
      )}

      {/* lesson name on hover (desktop) */}
      <span
        dir="ltr"
        className="pointer-events-none absolute start-full top-1/2 z-10 ms-3 hidden max-w-[220px] -translate-y-1/2 truncate rounded-lg bg-slate-800 px-2 py-1 text-xs font-semibold text-white opacity-0 transition group-hover:opacity-100 lg:block"
      >
        {title}
      </span>
    </div>
  );

  if (locked) return content;

  return (
    <Link href={`/lesson/${id}`} prefetch={false} title={title}>
      {content}
    </Link>
  );
};
