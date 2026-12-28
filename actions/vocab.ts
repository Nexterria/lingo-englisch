"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { recordDailyActivity } from "@/db/daily-activity";
import db from "@/db/drizzle";
import { createWordReview } from "@/db/reviews";
import { userProgress, words } from "@/db/schema";
import { auth } from "@/lib/auth";
import { isDateKey } from "@/lib/daily-date";

const VOCAB_XP = 5;

/**
 * One answer in the vocabulary quiz. Right: 5 points. Wrong: the word goes
 * into the review (spaced repetition). Hearts are never lost here.
 */
export const recordVocabAnswer = async (
  wordId: number | null,
  correct: boolean,
  localDate: string
) => {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized.");
  if (!isDateKey(localDate)) throw new Error("Invalid local date.");

  if (!correct) {
    if (wordId === null) return;
    const word = await db.query.words.findFirst({
      where: eq(words.id, wordId),
      columns: { id: true },
    });
    if (!word) throw new Error("Word not found.");
    await createWordReview(userId, wordId);
    revalidatePath("/review");
    return;
  }

  await db
    .update(userProgress)
    .set({ points: sql`${userProgress.points} + ${VOCAB_XP}` })
    .where(eq(userProgress.userId, userId));
  await recordDailyActivity(userId, localDate, { xp: VOCAB_XP });
  revalidatePath("/quests");
};
