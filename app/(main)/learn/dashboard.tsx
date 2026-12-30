import Link from "next/link";

import { DailyMissionCard } from "@/components/daily-mission-card";
import { SkillTiles } from "@/components/practice/skill-tiles";
import { WeakTopicCard } from "@/components/practice/weak-topic-card";
import { WeekChart } from "@/components/practice/week-chart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Page } from "@/components/ui/page-header";
import { Progress } from "@/components/ui/progress";
import { StatTile } from "@/components/ui/stat-tile";
import { Section, TileLink } from "@/components/ui/tile-link";
import { getAttempts, getLearnerLevel } from "@/db/practice";
import {
  getCourseProgress,
  getDueReviewCount,
  getLevelSummary,
} from "@/db/queries";
import { getRewards, getWeek } from "@/db/stats";
import { formatNumber, locale, t } from "@/lib/i18n";
import { p } from "@/lib/i18n/practice";
import { dailyText } from "@/lib/practice/content";
import { ACHIEVEMENTS, rankOf, weeklyChallenge } from "@/lib/practice/rewards";
import { serverDateKey } from "@/lib/practice/seed";

/** Start page: go on learning first, then everything else at a glance. */
export const Dashboard = async () => {
  const [course, level, levels, due, rewards, week, attempts] =
    await Promise.all([
      getCourseProgress(),
      getLearnerLevel(),
      getLevelSummary(),
      getDueReviewCount(),
      getRewards(),
      getWeek(),
      getAttempts(),
    ]);
  const lesson = course?.activeLesson;
  const summary = levels.find((l) => l.level === level);
  const rank = rankOf(rewards.values.points);
  const today = serverDateKey();
  const text = dailyText(level, today);
  const challenge = weeklyChallenge(today, attempts);
  const earned = ACHIEVEMENTS.filter((a) => rewards.earned.has(a.key)).slice(-3);

  return (
    <Page>
      <h1 className="mb-5 text-2xl font-extrabold sm:text-3xl">
        {p.dash.hello} <span aria-hidden>👋</span>
      </h1>

      {lesson && (
        <section className="mb-6 rounded-3xl border border-b-4 border-lingo-primaryPressed bg-lingo-primary p-6 text-white shadow-card sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div className="min-w-0 flex-1 basis-64">
              <Badge className="bg-white/20 text-white">
                {p.dash.level} <bdi>{level}</bdi>
              </Badge>
              <h2 className="mt-2 text-xl font-extrabold sm:text-2xl">
                <bdi>{lesson.title}</bdi>
              </h2>
              {summary && (
                <>
                  <Progress
                    value={(summary.done / Math.max(summary.lessons, 1)) * 100}
                    aria-label={p.dash.path}
                    className="mt-4 h-2.5 bg-white/25"
                    indicatorClassName="bg-white"
                  />
                  <p className="mt-2 text-sm">
                    {p.dash.pathText(summary.done, summary.lessons)}
                  </p>
                </>
              )}
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto">
              <Button asChild size="lg" className="border-white bg-white text-brand-700 hover:bg-white/90 dark:text-lingo-primaryPressed">
                <Link href={`/lesson/${lesson.id}`}>{t.learn.continue}</Link>
              </Button>
              <Link
                href={`/learn?level=${level}`}
                className="inline-flex min-h-11 items-center justify-center rounded-xl font-bold text-white underline-offset-4 hover:underline"
              >
                {p.dash.path}
              </Link>
            </div>
          </div>
        </section>
      )}

      <DailyMissionCard />
      <WeakTopicCard />

      <div className="mb-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Link href="/review" className="rounded-2xl">
          <StatTile icon="🔁" label={p.dash.due} value={formatNumber(due)} />
        </Link>
        <Link href="/quests" className="rounded-2xl">
          <StatTile icon="🔥" label={p.dash.streak} value={formatNumber(rewards.values.streak)} />
        </Link>
        <StatTile
          icon="⭐"
          label={p.dash.points}
          value={formatNumber(rewards.values.points)}
          note={p.stats.levelTitle(rank.rank)}
        />
        <Link href="/city" className="rounded-2xl">
          <StatTile icon="🏙️" label={p.stats.kept} value={formatNumber(rewards.values.kept)} />
        </Link>
      </div>

      <Section title={p.dash.skills}>
        <SkillTiles />
      </Section>

      <div className="mb-10 grid gap-4 sm:grid-cols-2">
        <TileLink
          href={`/practice/reading/${text.id}`}
          emoji={text.emoji}
          title={p.dash.today}
          text={<bdi lang="en">{text.title}</bdi>}
        />
        <TileLink
          href={challenge.href}
          emoji={challenge.emoji}
          title={p.stats.challenge}
          text={challenge.title[locale.lang]}
        >
          <span className="mt-2 flex items-center gap-3">
            <Progress
              value={(challenge.count / challenge.goal) * 100}
              aria-label={p.stats.challenge}
              className="h-2 flex-1"
            />
            <span className="text-sm text-muted-foreground">
              {formatNumber(challenge.count)} / {formatNumber(challenge.goal)}
            </span>
          </span>
        </TileLink>
      </div>

      <Section title={p.stats.week}>
        {week.answers ? <WeekChart days={week.days} /> : <Card>{p.stats.empty}</Card>}
      </Section>

      {earned.length > 0 && (
        <Section title={p.stats.achievements}>
          <ul className="flex flex-wrap gap-3">
            {earned.map((a) => (
              <li key={a.key}>
                <Badge tone="gold" className="px-4 py-2 text-sm">
                  <span aria-hidden>{a.emoji}</span> {a.title[locale.lang]}
                </Badge>
              </li>
            ))}
          </ul>
          <Link
            href="/stats"
            className="mt-2 inline-flex min-h-11 items-center font-bold text-brand-600 hover:underline"
          >
            {p.stats.title}
          </Link>
        </Section>
      )}
    </Page>
  );
};
