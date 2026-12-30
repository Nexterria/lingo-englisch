import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { getMilestoneValues } from "@/db/queries";
import { formatNumber, t } from "@/lib/i18n";
import { milestone, type MilestoneKind } from "@/lib/milestones";

const KINDS: {
  kind: MilestoneKind;
  emoji: string;
  title: (value: string) => string;
}[] = [
  { kind: "kept", emoji: "🏙️", title: t.quests.keepWords },
  { kind: "points", emoji: "⭐", title: t.quests.earnXp },
  { kind: "missions", emoji: "🎭", title: t.quests.winMissions },
  { kind: "bosses", emoji: "🐉", title: t.quests.beatBosses },
];

/** The next step of every goal; there is always a next one. */
export const QuestList = async () => {
  const values = await getMilestoneValues();
  return (
    <ul className="w-full space-y-4">
      {KINDS.map(({ kind, emoji, title }) => {
        const { next, reached, percent } = milestone(kind, values[kind]);
        return (
          <li key={kind} className="flex w-full items-center gap-x-3">
            <span
              aria-hidden
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-muted text-2xl"
            >
              {emoji}
            </span>
            <div className="flex w-full flex-col gap-y-1.5">
              <p className="text-sm font-bold">{title(formatNumber(next))}</p>
              <Progress
                value={percent}
                aria-label={title(formatNumber(next))}
                className="h-2.5"
              />
              <p className="flex justify-between text-xs text-muted-foreground">
                <span>
                  {formatNumber(values[kind])} / {formatNumber(next)}
                </span>
                {reached > 0 && (
                  <span>{t.quests.reached(formatNumber(reached))}</span>
                )}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
};

export const Quests = () => (
  <div className="space-y-4 rounded-xl border border-border bg-card p-4">
    <div className="flex w-full items-center justify-between">
      <h3 className="text-lg font-bold">{t.quests.title}</h3>
      <Button asChild size="sm" variant="primaryOutline">
        <Link href="/quests">{t.quests.viewAll}</Link>
      </Button>
    </div>
    <QuestList />
  </div>
);
