"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { setDailyGoal } from "@/actions/daily-activity";
import { Button } from "@/components/ui/button";
import { formatNumber, t } from "@/lib/i18n";

const GOALS = [10, 20, 30, 50];

export const DailyGoalSelector = ({ initialGoal }: { initialGoal: number }) => {
  const [goal, setGoal] = useState(initialGoal);
  const [pending, startTransition] = useTransition();

  const choose = (value: number) =>
    startTransition(() => {
      setDailyGoal(value)
        .then(() => setGoal(value))
        .catch(() => toast.error(t.errors.generic));
    });

  return (
    <section className="mb-5 rounded-xl border border-border bg-card p-4">
      <h2 className="mb-3 font-bold">{t.settings.dailyGoal}</h2>
      <div className="flex flex-wrap gap-2" role="group">
        {GOALS.map((value) => (
          <Button
            type="button"
            key={value}
            size="sm"
            variant={goal === value ? "secondary" : "default"}
            disabled={pending}
            aria-pressed={goal === value}
            onClick={() => choose(value)}
          >
            {formatNumber(value)} XP
          </Button>
        ))}
      </div>
    </section>
  );
};
