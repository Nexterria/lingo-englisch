"use client";

import { useEffect, useState } from "react";

import { Flame } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

import { getDailyGoalStatus, getStreak } from "@/actions/daily-activity";
import { formatNumber, t } from "@/lib/i18n";
import { localDateKey } from "@/lib/daily-date";

export const StreakDisplay = () => {
  const [streak, setStreak] = useState<number>();
  const [goal, setGoal] = useState<{ xp: number; goal: number }>();

  useEffect(() => {
    Promise.all([
      getStreak(localDateKey()),
      getDailyGoalStatus(localDateKey()),
    ])
      .then(([days, status]) => {
        setStreak(days);
        setGoal({ xp: status.xp, goal: status.goal });
      })
      .catch(() => toast.error(t.errors.generic));
  }, []);

  const ratio = goal ? Math.min(1, goal.xp / Math.max(goal.goal, 1)) : 0;
  const degrees = Math.round(ratio * 360);

  return (
    <Link
      href="/quests"
      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-bold text-orange-500 hover:bg-orange-50 dark:hover:bg-accent"
      aria-label={`${t.quests.streak}: ${streak ?? 0}`}
      title={t.quests.streak}
    >
      <span className="relative inline-flex h-6 w-6 items-center justify-center">
        <span
          aria-hidden
          className="absolute inset-0 rounded-full"
          style={{
            background: `conic-gradient(hsl(var(--lingo-gold)) ${degrees}deg, hsl(var(--border)) ${degrees}deg 360deg)`,
          }}
        />
        <span
          aria-hidden
          className="absolute inset-[2px] rounded-full bg-background"
        />
        <Flame className="relative h-4 w-4 text-orange-500" aria-hidden />
      </span>
      {formatNumber(streak ?? 0)}
    </Link>
  );
};
