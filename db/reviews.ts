import { and, eq } from "drizzle-orm";

import db from "./drizzle";
import { reviews } from "./schema";
import { scheduleReview } from "@/lib/srs";
import { dueText } from "@/lib/word-review";

const initialState = {
  ease: 2500,
  intervalDays: 0,
  reps: 0,
  lapses: 0,
};

export const updateChallengeReview = async (
  userId: string,
  challengeId: number,
  correct: boolean
) => {
  const existing = await db.query.reviews.findFirst({
    where: and(
      eq(reviews.userId, userId),
      eq(reviews.challengeId, challengeId)
    ),
  });

  if (!existing && correct) return;

  const result = scheduleReview(existing ?? initialState, correct ? 4 : 1);
  const values = {
    ease: result.ease,
    intervalDays: result.intervalDays,
    dueAt: dueText(result),
    reps: result.reps,
    lapses: result.lapses,
    lastResult: result.lastResult,
  };

  if (existing) {
    await db.update(reviews).set(values).where(eq(reviews.id, existing.id));
  } else {
    await db.insert(reviews).values({
      userId,
      challengeId,
      ...values,
    });
  }
};

export const createWordReview = async (userId: string, wordId: number) => {
  await db
    .insert(reviews)
    .values({
      userId,
      wordId,
      dueAt: new Date().toISOString(),
    })
    .onConflictDoNothing();
};
