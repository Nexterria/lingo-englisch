"use client";

import { useEffect, useState } from "react";

import { Check } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

import { getDailyMission } from "@/actions/daily-mission";
import { Button } from "@/components/ui/button";
import { nextStep, type DailyMission } from "@/lib/daily-mission";
import { localDateKey } from "@/lib/daily-date";
import { formatNumber, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** The three steps of today with one button to the next one. */
export const DailyMissionCard = () => {
  const [mission, setMission] = useState<DailyMission>();

  useEffect(() => {
    let active = true;
    getDailyMission(localDateKey())
      .then((m) => active && setMission(m))
      .catch(() => toast.error(t.errors.generic));
    return () => {
      active = false;
    };
  }, []);

  // same height while loading, so the page does not jump
  if (!mission)
    return (
      <div
        aria-busy
        className="mb-6 h-[300px] animate-pulse rounded-2xl border border-border bg-card sm:h-[230px]"
      />
    );

  const step = nextStep(mission);
  const steps = [
    {
      key: "review",
      emoji: "🔁",
      title: t.daily.review,
      text: mission.review.target
        ? t.daily.reviewText(
            formatNumber(mission.review.done),
            formatNumber(mission.review.target)
          )
        : t.daily.reviewNone,
      done: mission.review.done >= mission.review.target,
      href: "/review",
    },
    {
      key: "lesson",
      emoji: "📗",
      title: t.daily.lesson,
      text: mission.lesson.title ?? t.daily.lessonNone,
      done: mission.lesson.done,
      href: mission.lesson.id ? `/lesson/${mission.lesson.id}` : "/learn",
    },
    {
      key: "use",
      emoji: "🎭",
      title: t.daily.use,
      text: t.daily.useText,
      done: mission.use.done,
      href: "/practice",
    },
  ] as const;
  const started = steps.some((s) => s.done && s.text !== t.daily.reviewNone);
  const href = steps.find((s) => s.key === step)?.href ?? "/games";

  return (
    <section
      aria-labelledby="daily-mission"
      className="mb-6 rounded-2xl border border-border bg-card p-5 shadow-card"
    >
      <h2 id="daily-mission" className="text-xl font-extrabold">
        {step ? t.daily.title : `🎉 ${t.daily.done}`}
      </h2>
      <p className="text-sm text-muted-foreground">
        {step ? t.daily.subtitle : t.daily.doneText}
      </p>

      <ol className="my-4 grid gap-2 sm:grid-cols-3">
        {steps.map((s) => (
          <li key={s.key}>
            <Link
              href={s.href}
              className={cn(
                "flex h-full items-center gap-3 rounded-xl border px-3 py-2 transition hover:brightness-95",
                s.done
                  ? "border-lingo-success/50 bg-lingo-successSoft"
                  : s.key === step
                    ? "border-brand-500 bg-brand-50"
                    : "border-border"
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-lg",
                  s.done ? "bg-lingo-primary text-white" : "bg-muted"
                )}
              >
                {s.done ? <Check className="h-5 w-5" /> : s.emoji}
              </span>
              <span className="min-w-0">
                <span className="block font-bold leading-snug">{s.title}</span>
                <span className="line-clamp-2 text-xs leading-snug text-muted-foreground">
                  {s.text}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ol>

      <Button asChild className="w-full sm:w-auto">
        <Link href={href}>
          {step ? (started ? t.daily.next : t.daily.start) : t.daily.more}
        </Link>
      </Button>
    </section>
  );
};
