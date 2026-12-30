"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import db from "@/db/drizzle";
import { givePoints } from "@/db/daily-activity";
import { createWordReview } from "@/db/reviews";
import { reviews, userMistakes, words } from "@/db/schema";
import { auth } from "@/lib/auth";
import { scheduleReview } from "@/lib/srs";
import { isDateKey } from "@/lib/daily-date";
import { dueText } from "@/lib/word-review";

export const addWordToReview = async (wordId: number) => {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized.");

  const word = await db.query.words.findFirst({
    where: eq(words.id, wordId),
    columns: { id: true },
  });
  if (!word) throw new Error("Word not found.");

  await createWordReview(userId, wordId);
  revalidatePath("/review");
  revalidatePath("/learn");
  return { success: true };
};

const REVIEW_XP = 5;

/** One card of the review: a word, an exercise or an own mistake. */
export const recordReviewAnswer = async (
  reviewId: number,
  correct: boolean,
  localDate: string,
  kind: "word" | "mistake" = "word"
) => {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized.");
  if (!isDateKey(localDate)) throw new Error("Invalid local date.");

  const table = kind === "mistake" ? userMistakes : reviews;
  const [card] = await db
    .select({
      ease: table.ease,
      intervalDays: table.intervalDays,
      reps: table.reps,
      lapses: table.lapses,
    })
    .from(table)
    .where(and(eq(table.id, reviewId), eq(table.userId, userId)));
  if (!card) throw new Error("Review card not found.");

  const result = scheduleReview(card, correct ? 4 : 1);
  await db
    .update(table)
    .set({
      ease: result.ease,
      intervalDays: result.intervalDays,
      dueAt: dueText(result),
      reps: result.reps,
      lapses: result.lapses,
      ...(kind === "word" ? { lastResult: result.lastResult } : {}),
    })
    .where(eq(table.id, reviewId));
  if (correct) await givePoints(userId, localDate, REVIEW_XP, { reviews: 1 });
};
