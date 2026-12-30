import Link from "next/link";
import { redirect } from "next/navigation";
import type { ComponentProps } from "react";
import { and, inArray, isNotNull, sql } from "drizzle-orm";

import { Quiz } from "@/app/lesson/quiz";
import { Button } from "@/components/ui/button";
import db from "@/db/drizzle";
import {
  getDueReviewCount,
  getDueReviews,
  getUserProgress,
} from "@/db/queries";
import { words } from "@/db/schema";
import { getGlossary, lessonTexts } from "@/lib/glossary";
import { t } from "@/lib/i18n";
import { seededRandom, usableWord, type QuizWord } from "@/lib/vocab-quiz";
import { mistakeChallenge, wordChallenge } from "@/lib/word-review";

type Exercise = ComponentProps<typeof Quiz>["initialLessonChallenges"][number];

const ReviewPage = async () => {
  const [{ cards, mistakes }, dueCount, userProgress] = await Promise.all([
    getDueReviews(),
    getDueReviewCount(),
    getUserProgress(),
  ]);
  if (!userProgress) redirect("/courses");

  if (cards.length + mistakes.length === 0)
    return (
      <div className="mx-auto max-w-lg px-6 text-center">
        <h1 className="mb-2 text-2xl font-bold">{t.review.title}</h1>
        <p className="mb-6 text-muted-foreground">{t.review.empty}</p>
        <Button asChild variant="primary" size="lg">
          <Link href="/learn">{t.daily.next}</Link>
        </Button>
      </div>
    );

  // wrong answers from the same levels
  const levels = [
    ...new Set(cards.flatMap((c) => (c.word ? [c.word.level] : []))),
  ];
  const pool = levels.length
    ? (
        await db
          .select({
            id: words.id,
            english: words.english,
            meaningFa: sql<string>`${words.meaningFa}`,
            audioUrl: words.audioUrl,
          })
          .from(words)
          .where(
            and(
              inArray(words.level, levels),
              isNotNull(words.meaningFa),
              words.taught
            )
          )
          .orderBy(sql`random()`)
          .limit(200)
      ).filter(usableWord)
    : [];

  // the same mix while this round is open, another one next time
  const seed = [...cards, ...mistakes].reduce(
    (sum, card) => sum * 31 + card.id + card.reps,
    17
  );
  const random = seededRandom(seed);
  const wordCards = cards.flatMap((card, i): Exercise[] => {
    if (card.challenge)
      return [
        {
          ...card.challenge,
          completed: false,
          reviewId: card.id,
          reviewKind: "word" as const,
        },
      ];
    if (!card.word?.meaningFa) return [];
    const word: QuizWord = { ...card.word, meaningFa: card.word.meaningFa };
    return [wordChallenge(card, word, pool, t.vocab, random, i + 1)];
  });
  const mistakeCards = mistakes.map((m, i): Exercise =>
    mistakeChallenge(m, t.review, random, cards.length + i + 1)
  );
  // own mistakes in between, not all at once
  const gap = Math.max(2, Math.floor(wordCards.length / (mistakes.length + 1)));
  const challenges = wordCards.flatMap((card, i) =>
    (i + 1) % gap === 0 && mistakeCards.length
      ? [card, mistakeCards.shift()!]
      : [card]
  );
  challenges.push(...mistakeCards);

  return (
    <div className="flex h-full flex-col">
      <h1 className="sr-only">{t.review.title}</h1>
      <p className="sr-only">{t.review.subtitle}</p>
      <Quiz
        key={challenges.map((c) => c.id).join()}
        glossary={await getGlossary(lessonTexts(challenges))}
        initialLessonId={0}
        initialLessonChallenges={challenges}
        initialHearts={userProgress.hearts}
        initialPoints={userProgress.points}
        initialPercentage={0}
        reviewMode
        practiceAgainHref={
          dueCount > challenges.length ? `/review?r=${seed}` : undefined
        }
      />
    </div>
  );
};

export default ReviewPage;
