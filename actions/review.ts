"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import db from "@/db/drizzle";
import { recordDailyActivity } from "@/db/daily-activity";
import { createWordReview } from "@/db/reviews";
import { reviews, words } from "@/db/schema";
import { auth } from "@/lib/auth";
import { scheduleReview } from "@/lib/srs";
import { isDateKey } from "@/lib/daily-date";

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

export const recordReviewAnswer = async (
  reviewId: number,
  correct: boolean,
  localDate: string
) => {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized.");
  if (!isDateKey(localDate)) throw new Error("Invalid local date.");

  const review = await db.query.reviews.findFirst({
    where: and(eq(reviews.id, reviewId), eq(reviews.userId, userId)),
  });
  if (!review) throw new Error("Review card not found.");

  const result = scheduleReview(review, correct ? 4 : 1);
  await db
    .update(reviews)
    .set({
      ease: result.ease,
      intervalDays: result.intervalDays,
      dueAt: result.dueAt.toISOString(),
      reps: result.reps,
      lapses: result.lapses,
      lastResult: result.lastResult,
    })
    .where(eq(reviews.id, reviewId));
  if (correct) await recordDailyActivity(userId, localDate, { reviews: 1 });
  if (correct) await recordDailyActivity(userId, localDate, { reviews: 1 });
};
