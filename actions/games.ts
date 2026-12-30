"use server";

import { and, count, eq, inArray } from "drizzle-orm";

import { givePoints } from "@/db/daily-activity";
import db from "@/db/drizzle";
import { gameResults, reviews } from "@/db/schema";
import { recordWordAnswers } from "@/db/word-reviews";
import { auth } from "@/lib/auth";
import { isDateKey } from "@/lib/daily-date";
import { gameXp, isGame } from "@/lib/games";

/** From this many right answers on, a game counts for the daily mission. */
const COUNTS_FROM = 5;

export const finishGame = async (
  game: string,
  topic: string,
  answers: { wordId: number; correct: boolean }[],
  won: boolean,
  localDate: string
) => {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized.");
  if (!isGame(game) || !isDateKey(localDate) || answers.length > 200)
    throw new Error("Invalid game.");

  const ids = [...new Set(answers.map((a) => a.wordId))];
  const own = ids.length
    ? await db
        .select({ wordId: reviews.wordId })
        .from(reviews)
        .where(and(eq(reviews.userId, userId), inArray(reviews.wordId, ids)))
    : [];
  const mine = new Set(own.map((r) => r.wordId));
  // one wrong answer decides about a word, however often it came
  const byWord = new Map<number, boolean>();
  for (const { wordId, correct } of answers)
    if (mine.has(wordId))
      byWord.set(wordId, (byWord.get(wordId) ?? true) && correct);
  await recordWordAnswers(
    userId,
    [...byWord].map(([wordId, correct]) => ({ wordId, correct })),
    // a slip against the clock does not throw a word back to the start
    { gentle: game !== "boss" }
  );

  const right = answers.filter((a) => a.correct).length;
  const xp = gameXp(right, won);
  await db
    .insert(gameResults)
    .values({ userId, game, topic: topic.slice(0, 40), score: right, won });
  await givePoints(
    userId,
    localDate,
    xp,
    right >= COUNTS_FROM ? { uses: 1 } : {}
  );
  const [played] = await db
    .select({ count: count() })
    .from(gameResults)
    .where(and(eq(gameResults.userId, userId), eq(gameResults.game, game)));
  return { xp, played: played.count };
};
