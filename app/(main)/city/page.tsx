import Link from "next/link";

import { Page } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { getDueReviewCount, getLearnedWords } from "@/db/queries";
import { formatNumber, locale, t } from "@/lib/i18n";
import { milestone } from "@/lib/milestones";
import { TOPICS } from "@/lib/topics";
import { wordStage } from "@/lib/word-review";

import { CityMap, type District } from "./city-map";

export const metadata = { title: t.city.title };

const CityPage = async () => {
  const [learned, due] = await Promise.all([
    getLearnedWords(),
    getDueReviewCount(),
  ]);
  const now = new Date().toISOString();
  const districts = new Map<string, District>();
  for (const w of learned) {
    const key = w.category ?? "";
    if (!districts.has(key))
      districts.set(key, {
        key,
        name: TOPICS[key]?.[locale.lang] ?? t.nav.words,
        words: [],
      });
    districts.get(key)!.words.push({
      id: w.id,
      english: w.english,
      meaning: w.meaningFa ?? "",
      audioUrl: w.audioUrl,
      stage: wordStage(w.intervalDays),
      dark: w.dueAt <= now,
    });
  }
  const kept = learned.filter(
    (w) => wordStage(w.intervalDays) === "kept"
  ).length;
  const goal = milestone("kept", kept);

  return (
    <Page>
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-2xl font-extrabold">{t.city.title}</h1>
          <Link
            href="/quests"
            className="inline-flex min-h-11 items-center font-bold text-brand-700 hover:underline"
          >
            {t.city.goals}
          </Link>
        </div>
        <p className="mb-4 text-muted-foreground">{t.city.subtitle}</p>

        <div className="mb-6 rounded-2xl border border-border bg-card p-4">
          <div className="mb-2 flex items-baseline justify-between gap-4">
            <p className="text-sm font-bold">
              {t.city.next(formatNumber(goal.next))}
            </p>
            <p className="whitespace-nowrap font-extrabold tabular-nums">
              {formatNumber(kept)} / {formatNumber(goal.next)}
            </p>
          </div>
          <Progress
            value={goal.percent}
            aria-label={t.city.next(formatNumber(goal.next))}
          />
          <p className="mt-2 text-xs text-muted-foreground">{t.city.legend}</p>
        </div>

        {learned.length === 0 ? (
          <p>{t.city.empty}</p>
        ) : (
          <>
            {due > 0 && (
              <Button asChild variant="primary" size="lg" className="mb-6 w-full">
                <Link href="/review">{t.city.review(formatNumber(due))}</Link>
              </Button>
            )}
            <CityMap districts={[...districts.values()]} />
          </>
        )}
      </Page>
  );
};

export default CityPage;
