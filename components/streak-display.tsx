"use client";

import { useEffect, useState } from "react";

import { Flame } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

import { getStreak } from "@/actions/daily-activity";
import { formatNumber, t } from "@/lib/i18n";
import { localDateKey } from "@/lib/daily-date";

export const StreakDisplay = () => {
  const [streak, setStreak] = useState<number>();

  useEffect(() => {
    getStreak(localDateKey())
      .then(setStreak)
      .catch(() => toast.error(t.errors.generic));
  }, []);

  return (
    <Link
      href="/quests"
      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-bold text-orange-500 hover:bg-orange-50 dark:hover:bg-accent"
      aria-label={`${t.quests.streak}: ${streak ?? 0}`}
      title={t.quests.streak}
    >
      <Flame className="h-5 w-5" aria-hidden />
      {formatNumber(streak ?? 0)}
    </Link>
  );
};
