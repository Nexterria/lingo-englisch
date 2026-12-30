import { and, eq, inArray, sql } from "drizzle-orm";

import { scheduleReview } from "@/lib/srs";
import { dueText } from "@/lib/word-review";

import db from "./drizzle";
import { reviews, words } from "./schema";

const initialState = { ease: 2500, intervalDays: 0, reps: 0, lapses: 0 };

type Answer = { wordId: number; correct: boolean };

/**
 * Answers about words, from lessons, the quiz and the games. A new word
 * starts its repetition. A right answer only counts when the word is due:
 * answering it five times in one day does not mean it is remembered. A
 * wrong one always brings it back at once. `gentle` (games against the clock):
 * it only comes back, without losing what was reached.
 */
export const recordWordAnswers = async (
  userId: string,
  answers: Answer[],
  { gentle = false } = {}
) => {
  if (answers.length === 0) return;
  const known = await db
    .select()
    .from(reviews)
    .where(
      and(
        eq(reviews.userId, userId),
        inArray(
          reviews.wordId,
          answers.map((a) => a.wordId)
        )
      )
    );
  const byWord = new Map(known.map((r) => [r.wordId, r]));
  const now = new Date();
  const seen = new Set<number>();
  for (const { wordId, correct } of answers) {
    if (seen.has(wordId)) continue;
    seen.add(wordId);
    const existing = byWord.get(wordId);
    if (existing && correct && existing.dueAt > now.toISOString()) continue;
    if (existing && !correct && gentle) {
      if (existing.dueAt > now.toISOString())
        await db
          .update(reviews)
          .set({ dueAt: now.toISOString() })
          .where(eq(reviews.id, existing.id));
      continue;
    }
    const result = scheduleReview(
      existing ?? initialState,
      correct ? 4 : 1,
      now
    );
    const values = {
      ease: result.ease,
      intervalDays: result.intervalDays,
      dueAt: dueText(result),
      reps: result.reps,
      lapses: result.lapses,
      lastResult: result.lastResult,
    };
    await db
      .insert(reviews)
      .values({ userId, wordId, ...values })
      .onConflictDoUpdate({
        target: [reviews.userId, reviews.wordId],
        set: values,
      });
  }
};

/** The same by spelling; false if the dictionary does not have the word. */
export const recordWordAnswer = async (
  userId: string,
  english: string,
  correct: boolean
) => {
  const [word] = await db
    .select({ id: words.id })
    .from(words)
    .where(and(sql`lower(${words.english}) = ${english}`, words.taught))
    .limit(1);
  if (!word) return false;
  await recordWordAnswers(userId, [{ wordId: word.id, correct }]);
  return true;
};
