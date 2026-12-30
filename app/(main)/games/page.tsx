import Link from "next/link";
import { and, eq, max } from "drizzle-orm";

import { Page } from "@/components/ui/page-header";
import db from "@/db/drizzle";
import { getLearnedWords } from "@/db/queries";
import { gameResults } from "@/db/schema";
import { auth } from "@/lib/auth";
import { BOSS_MIN_WORDS, MIN_WORDS } from "@/lib/games";
import { formatNumber, locale, t } from "@/lib/i18n";
import { TOPICS } from "@/lib/topics";

export const metadata = { title: t.games.title };

const tile =
  "rounded-2xl border border-border bg-card shadow-card p-4 transition hover:-translate-y-0.5 hover:border-brand-400";

const GamesPage = async () => {
  const { userId } = await auth();
  const [learned, best, beaten] = await Promise.all([
    getLearnedWords(),
    db
      .select({ game: gameResults.game, score: max(gameResults.score) })
      .from(gameResults)
      .where(eq(gameResults.userId, userId ?? ""))
      .groupBy(gameResults.game),
    db
      .selectDistinct({ topic: gameResults.topic })
      .from(gameResults)
      .where(
        and(
          eq(gameResults.userId, userId ?? ""),
          eq(gameResults.game, "boss"),
          gameResults.won
        )
      ),
  ]);
  const byTopic = new Map<string, number>();
  for (const w of learned)
    if (w.category) byTopic.set(w.category, (byTopic.get(w.category) ?? 0) + 1);
  const bosses = Object.entries(TOPICS)
    .map(([key, topic]) => ({ key, topic, count: byTopic.get(key) ?? 0 }))
    .filter((b) => b.count >= BOSS_MIN_WORDS);
  const won = new Set(beaten.map((b) => b.topic));
  const enough = learned.length >= MIN_WORDS;
  const games = [
    { key: "blitz", emoji: "⚡", title: t.games.blitz, text: t.games.blitzText },
    { key: "duel", emoji: "🎧", title: t.games.duel, text: t.games.duelText },
  ];

  return (
    <Page>
        <h1 className="text-2xl font-extrabold">{t.games.title}</h1>
        <p className="mb-6 text-muted-foreground">{t.games.subtitle}</p>
        {!enough ? (
          <p className="rounded-2xl border border-border bg-card p-4">
            {t.games.needWords(formatNumber(MIN_WORDS))}
          </p>
        ) : (
          <>
            <ul className="grid gap-3 sm:grid-cols-2">
              {games.map((g) => {
                const score = best.find((b) => b.game === g.key)?.score;
                return (
                  <li key={g.key}>
                    <Link href={`/games/${g.key}`} className={`${tile} flex h-full gap-4`}>
                      <span aria-hidden className="text-4xl leading-none">
                        {g.emoji}
                      </span>
                      <span>
                        <span className="block font-extrabold">{g.title}</span>
                        <span className="block text-sm leading-relaxed text-muted-foreground">
                          {g.text}
                        </span>
                        {!!score && (
                          <span className="text-sm font-bold text-brand-700">
                            {t.games.best(formatNumber(score))}
                          </span>
                        )}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>

            <h2 className="mt-8 text-xl font-extrabold">🐉 {t.games.boss}</h2>
            <p className="mb-4 text-muted-foreground">{t.games.bossText}</p>
            {bosses.length === 0 && (
              <p>{t.games.bossNeed(formatNumber(BOSS_MIN_WORDS))}</p>
            )}
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {bosses.map(({ key, topic, count }) => (
                <li key={key}>
                  <Link href={`/games/boss?topic=${key}`} className={`${tile} block h-full`}>
                    <span className="block font-extrabold leading-snug">
                      {topic[locale.lang]}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {t.city.words(formatNumber(count))}
                    </span>
                    {won.has(key) && (
                      <span className="block text-sm font-bold text-brand-700">
                        🏆 {t.games.beaten}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </Page>
  );
};

export default GamesPage;
