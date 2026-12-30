"use server";

import { eq } from "drizzle-orm";

import { givePoints } from "@/db/daily-activity";
import db from "@/db/drizzle";
import { words } from "@/db/schema";
import { recordWordAnswers } from "@/db/word-reviews";
import { auth } from "@/lib/auth";
import { isDateKey } from "@/lib/daily-date";

const VOCAB_XP = 5;

/**
 * One answer in the vocabulary quiz. Right: 5 points. The word goes into the
 * review (spaced repetition), wrong ones at once. Hearts are never lost here.
 */
export const recordVocabAnswer = async (
  wordId: number | null,
  correct: boolean,
  localDate: string
) => {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized.");
  if (!isDateKey(localDate)) throw new Error("Invalid local date.");

  if (wordId !== null) {
    const word = await db.query.words.findFirst({
      where: eq(words.id, wordId),
      columns: { id: true },
    });
    if (!word) throw new Error("Word not found.");
    await recordWordAnswers(userId, [{ wordId, correct }]);
  }
  if (!correct) return;

  await givePoints(userId, localDate, VOCAB_XP);
};
