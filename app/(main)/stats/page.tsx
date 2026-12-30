import Link from "next/link";

import { WeekChart } from "@/components/practice/week-chart";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Page, PageHeader } from "@/components/ui/page-header";
import { Progress } from "@/components/ui/progress";
import { StatTile } from "@/components/ui/stat-tile";
import { Section, TileLink } from "@/components/ui/tile-link";
import { getAttempts, getSkillStats, getWeakTopics } from "@/db/practice";
import { getLearnedWords, getLevelSummary } from "@/db/queries";
import { getRewards, getWeek } from "@/db/stats";
import { formatNumber, locale, t } from "@/lib/i18n";
import { p } from "@/lib/i18n/practice";
import { accuracyOf } from "@/lib/practice/progress";
import { ACHIEVEMENTS, rankOf } from "@/lib/practice/rewards";
import { SKILL_EMOJI } from "@/lib/skills";
import { cn } from "@/lib/utils";

export const metadata = { title: p.stats.title };

const StatsPage = async () => {
  const [week, skills, weak, rewards, learned, levels, rows] =
    await Promise.all([
      getWeek(),
      getSkillStats(),
      getWeakTopics(),
      getRewards(),
      getLearnedWords(),
      getLevelSummary(),
      getAttempts(),
    ]);
  const rank = rankOf(rewards.values.points);
  const percent = (value: number | null) =>
    value === null ? "–" : `${formatNumber(value)} %`;
  const since = week.first
    ? new Date(`${week.first}T12:00:00Z`).toLocaleDateString(
        locale.lang === "fa" ? "fa-IR" : "de-DE"
      )
    : null;

  return (
    <Page>
      <PageHeader
        title={p.stats.title}
        subtitle={`${p.stats.subtitle}${since ? ` ${p.stats.since(since)}` : ""}`}
      />

      <Section title={p.stats.week}>
        <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatTile
            label={p.stats.time}
            value={p.stats.minutes(Math.round(week.minutes))}
          />
          <StatTile label={p.stats.answers} value={formatNumber(week.answers)} />
          <StatTile label={p.stats.accuracy} value={percent(week.accuracy)} />
          <StatTile
            label={p.stats.kept}
            value={formatNumber(rewards.values.kept)}
            note={p.stats.keptNote(learned.length)}
          />
        </div>
        {week.answers === 0 ? (
          <Card>{p.stats.empty}</Card>
        ) : (
          <WeekChart days={week.days} />
        )}
      </Section>

      <Section title={p.stats.weak}>
        {weak.length === 0 ? (
          <Card>{p.stats.weakNone}</Card>
        ) : (
          <ul className="space-y-3">
            {weak.map((topic) => (
              <li key={topic.slug}>
                <Card className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-extrabold">
                      {locale.lang === "fa"
                        ? topic.titleFa
                        : (topic.titleDe ?? topic.titleFa)}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {p.practice.accuracy(
                        Math.round(topic.accuracy * 100),
                        topic.answers
                      )}
                    </p>
                  </div>
                  <Button asChild size="sm" variant="primary">
                    <Link href={`/practice/grammar/${topic.slug}`}>
                      {p.dash.practise}
                    </Link>
                  </Button>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={p.stats.skills} note={p.practice.accuracyNote}>
        <Card>
          <ul className="space-y-5">
            {skills.map(({ skill, accuracy, answers }) => {
              const own = rows.filter((r) => r.skill === skill);
              const use = accuracyOf(own.filter((r) => r.active));
              const know = accuracyOf(own.filter((r) => !r.active));
              return (
                <li key={skill}>
                  <p className="mb-1 flex flex-wrap justify-between gap-2">
                    <span className="font-bold">
                      <span aria-hidden>{SKILL_EMOJI[skill]}</span> {p.skills[skill]}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {accuracy === null
                        ? p.practice.noAnswers
                        : p.practice.accuracy(accuracy, answers)}
                    </span>
                  </p>
                  <Progress value={accuracy ?? 0} aria-label={p.skills[skill]} className="h-2.5" />
                  {know !== null && use !== null && (
                    <p className="mt-1 text-sm text-muted-foreground">
                      {p.stats.recognise}: {percent(know)} · {p.stats.use}: {percent(use)}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      </Section>

      <Section title={p.stats.levels}>
        <Card>
          <ul className="space-y-4">
            {levels.map((l) => (
              <li key={l.level} className="flex items-center gap-4">
                <bdi className="w-8 font-extrabold">{l.level}</bdi>
                <Progress
                  value={(l.done / Math.max(l.lessons, 1)) * 100}
                  aria-label={`${l.level}`}
                  className="h-2.5 flex-1"
                />
                <span className="w-24 text-end text-sm text-muted-foreground">
                  {formatNumber(l.done)} / {formatNumber(l.lessons)}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </Section>

      <Section title={p.stats.achievements}>
        <Card className="mb-4">
          <p className="mb-2 font-extrabold">⭐ {p.stats.levelTitle(rank.rank)}</p>
          <Progress value={rank.percent} aria-label={p.stats.levelTitle(rank.rank)} className="h-2.5" />
          <p className="mt-1 text-sm text-muted-foreground">
            {p.stats.toNext(rank.missing)}
          </p>
        </Card>
        <ul className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {ACHIEVEMENTS.map((a) => {
            const has = rewards.earned.has(a.key);
            return (
              <li
                key={a.key}
                className={cn(
                  "rounded-2xl border p-4 text-center",
                  has
                    ? "border-lingo-gold bg-lingo-goldSoft text-lingo-goldForeground"
                    : "border-dashed border-input text-muted-foreground"
                )}
              >
                <span aria-hidden className={cn("text-3xl", !has && "opacity-50 grayscale")}>
                  {a.emoji}
                </span>
                <p className="mt-1 text-sm font-bold leading-snug">
                  {a.title[locale.lang]}
                </p>
                <p className="text-xs">
                  {has
                    ? "✓"
                    : `${formatNumber(Math.min(rewards.values[a.value], a.goal))} / ${formatNumber(a.goal)}`}
                </p>
              </li>
            );
          })}
        </ul>
        <div className="grid gap-4 sm:grid-cols-2">
          <TileLink href="/quests" emoji="🎯" title={t.nav.quests} />
          <TileLink href="/city" emoji="🏙️" title={t.nav.city} />
        </div>
      </Section>
    </Page>
  );
};

export default StatsPage;
