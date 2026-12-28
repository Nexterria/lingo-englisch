import { randomInt } from "node:crypto";

import Link from "next/link";
import { redirect } from "next/navigation";
import { and, count, eq, inArray, isNotNull, sql } from "drizzle-orm";

import { Quiz } from "@/app/lesson/quiz";
import { FeedWrapper } from "@/components/feed-wrapper";
import db from "@/db/drizzle";
import { getUserProgress } from "@/db/queries";
import { reviews, words } from "@/db/schema";
import { auth } from "@/lib/auth";
import { getGlossary, lessonTexts } from "@/lib/glossary";
import { formatNumber, t } from "@/lib/i18n";
import {
  buildVocabRound,
  seededRandom,
  VOCAB_LEVELS,
  type QuizWord,
} from "@/lib/vocab-quiz";

const MINE = "mine";

/** a new random round each time ("r" in the address) */
const newSeed = () => randomInt(1, 1_000_000_000);

type VocabPageProps = {
  searchParams: Promise<{ level?: string; r?: string }>;
};

const quizColumns = {
  id: words.id,
  english: words.english,
  meaningFa: sql<string>`${words.meaningFa}`,
  audioUrl: words.audioUrl,
};

const randomWords = (level: string, limit: number) =>
  db
    .select(quizColumns)
    .from(words)
    .where(and(eq(words.level, level), isNotNull(words.meaningFa)))
    .orderBy(sql`random()`)
    .limit(limit);

const VocabPage = async ({ searchParams }: VocabPageProps) => {
  const params = await searchParams;
  const [userProgress, { userId }] = await Promise.all([
    getUserProgress(),
    auth(),
  ]);
  if (!userProgress || !userId) redirect("/courses");

  const level =
    params.level === MINE ||
    VOCAB_LEVELS.includes(params.level as (typeof VOCAB_LEVELS)[number])
      ? params.level
      : undefined;

  if (!level) {
    const [counts, [mine]] = await Promise.all([
      db
        .select({ level: words.level, count: count() })
        .from(words)
        .where(isNotNull(words.meaningFa))
        .groupBy(words.level),
      db
        .select({ count: count() })
        .from(reviews)
        .where(and(eq(reviews.userId, userId), isNotNull(reviews.wordId))),
    ]);
    const byLevel = new Map(counts.map((row) => [row.level, row.count]));
    const choices = [
      ...VOCAB_LEVELS.filter((l) => byLevel.get(l)).map((l) => ({
        href: `/vocab?level=${l}`,
        title: l,
        text: t.vocab.levelWords(formatNumber(byLevel.get(l) ?? 0)),
      })),
      ...(mine.count > 0
        ? [
            {
              href: `/vocab?level=${MINE}`,
              title: t.vocab.mine,
              text: t.vocab.levelWords(formatNumber(mine.count)),
            },
          ]
        : []),
    ];

    return (
      <div className="px-6">
        <FeedWrapper>
          <h1 className="text-2xl font-bold text-neutral-800">
            {t.vocab.title}
          </h1>
          <p className="mb-6 text-muted-foreground">{t.vocab.subtitle}</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {choices.map((choice, i) => (
              <Link
                key={choice.href}
                href={choice.href}
                style={{ animationDelay: `${i * 60}ms` }}
                className="rounded-2xl border-2 border-b-4 border-slate-200 bg-white p-4 transition hover:-translate-y-0.5 hover:bg-slate-50 hover:shadow-md active:translate-y-0 active:border-b-2 motion-safe:animate-rise-in dark:border-border dark:bg-card dark:hover:bg-accent"
              >
                <p className="text-xl font-black text-brand-700 dark:text-brand-200">
                  {choice.title}
                </p>
                <p className="text-sm text-muted-foreground">{choice.text}</p>
              </Link>
            ))}
          </div>
          <p className="mt-6 text-sm text-muted-foreground">{t.vocab.hint}</p>
        </FeedWrapper>
      </div>
    );
  }

  const seed = Number(params.r) || newSeed();
  let roundWords: QuizWord[];
  let pool: QuizWord[];
  if (level === MINE) {
    const ids = await db
      .select({ wordId: reviews.wordId })
      .from(reviews)
      .where(and(eq(reviews.userId, userId), isNotNull(reviews.wordId)))
      .orderBy(reviews.dueAt)
      .limit(40);
    roundWords = ids.length
      ? await db
          .select(quizColumns)
          .from(words)
          .where(
            and(
              inArray(
                words.id,
                ids.map((row) => row.wordId!)
              ),
              isNotNull(words.meaningFa)
            )
          )
      : [];
    pool = await randomWords("A2", 300);
  } else {
    [roundWords, pool] = await Promise.all([
      randomWords(level, 40),
      randomWords(level, 300),
    ]);
  }

  const challenges = buildVocabRound({
    words: roundWords,
    pool,
    random: seededRandom(seed),
    text: {
      meaningOf: t.vocab.meaningOf,
      wordFor: t.vocab.wordFor,
      typeWord: t.vocab.typeWord,
      match: t.vocab.match,
    },
  });

  if (challenges.length === 0)
    return (
      <div className="mx-auto max-w-lg px-6 text-center">
        <h1 className="mb-2 text-2xl font-bold text-neutral-800">
          {t.vocab.title}
        </h1>
        <p className="mb-4 text-muted-foreground">{t.vocab.empty}</p>
        <Link href="/vocab" className="font-bold text-brand-600">
          {t.vocab.back}
        </Link>
      </div>
    );

  const nextSeed = newSeed();
  return (
    <div className="flex h-full flex-col">
      <h1 className="sr-only">{t.vocab.title}</h1>
      <Quiz
        key={seed}
        glossary={await getGlossary(lessonTexts(challenges))}
        initialLessonId={0}
        initialLessonChallenges={challenges}
        initialHearts={userProgress.hearts}
        initialPoints={userProgress.points}
        initialPercentage={0}
        vocabMode
        finishHref="/vocab"
        practiceAgainHref={`/vocab?level=${level}&r=${nextSeed}`}
      />
    </div>
  );
};

export default VocabPage;
