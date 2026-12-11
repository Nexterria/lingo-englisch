"use server";

import { auth } from "@/lib/auth";
import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { MAX_HEARTS } from "@/constants";
import { recordDailyActivity } from "@/db/daily-activity";
import db from "@/db/drizzle";
import { getUserProgress } from "@/db/queries";
import { updateChallengeReview } from "@/db/reviews";
import { challengeProgress, challenges, userProgress } from "@/db/schema";
import { isDateKey } from "@/lib/daily-date";
import { lessonStatuses } from "@/lib/validation";

export const upsertChallengeProgress = async (
  challengeId: number,
  localDate: string,
  bonusXp = 0
) => {
  const { userId } = await auth();

  if (!userId) throw new Error("Unauthorized.");
  if (!isDateKey(localDate)) throw new Error("Invalid local date.");
  if (![0, 5, 10, 20].includes(bonusXp))
    throw new Error("Invalid bonus XP.");

  const currentUserProgress = await getUserProgress();

  if (!currentUserProgress) throw new Error("User progress not found.");

  const challenge = await db.query.challenges.findFirst({
    columns: { lessonId: true },
    where: eq(challenges.id, challengeId),
  });

  if (!challenge) throw new Error("Challenge not found.");

  const lessonId = challenge.lessonId;

  // remember where the learner is, to continue there next time
  await db
    .update(userProgress)
    .set({ lastLessonId: lessonId })
    .where(eq(userProgress.userId, userId));

  const existingChallengeProgress = await db.query.challengeProgress.findFirst({
    where: and(
      eq(challengeProgress.userId, userId),
      eq(challengeProgress.challengeId, challengeId)
    ),
  });

  const isPractice = !!existingChallengeProgress;
  const earnedXp = 10 + bonusXp;

  // No hearts left is no stop: correct answers fill them up again.

  await updateChallengeReview(userId, challengeId, true);

  if (isPractice) {
    await db
      .update(challengeProgress)
      .set({
        completed: true,
      })
      .where(eq(challengeProgress.id, existingChallengeProgress.id));

    await db
      .update(userProgress)
      .set({
        hearts: Math.min(currentUserProgress.hearts + 1, MAX_HEARTS),
        points: currentUserProgress.points + earnedXp,
      })
      .where(eq(userProgress.userId, userId));

    await recordDailyActivity(userId, localDate, { xp: earnedXp });
    revalidatePath("/learn");
    revalidatePath("/review");
    revalidatePath("/lesson");
    revalidatePath("/quests");
    revalidatePath(`/lesson/${lessonId}`);
    return { earnedXp };
  }

  await db
    .insert(challengeProgress)
    .values({
      challengeId,
      userId,
      completed: true,
    })
    .onConflictDoNothing();

  // every correct answer: 10 points and one heart back
  await db
    .update(userProgress)
    .set({
      hearts: Math.min(currentUserProgress.hearts + 1, MAX_HEARTS),
      points: currentUserProgress.points + earnedXp,
    })
    .where(eq(userProgress.userId, userId));

  const statuses = lessonStatuses();
  const lessonChallenges = await db.query.challenges.findMany({
    columns: { id: true },
    where: statuses
      ? and(
          eq(challenges.lessonId, lessonId),
          inArray(challenges.validationStatus, statuses)
        )
      : eq(challenges.lessonId, lessonId),
    with: {
      challengeProgress: {
        where: eq(challengeProgress.userId, userId),
      },
    },
  });
  const lessonCompleted =
    lessonChallenges.length > 0 &&
    lessonChallenges.every((item) =>
      item.challengeProgress.some((progress) => progress.completed)
    );
  await recordDailyActivity(userId, localDate, {
    xp: earnedXp,
    lessons: lessonCompleted ? 1 : 0,
  });

  revalidatePath("/learn");
  revalidatePath("/review");
  revalidatePath("/lesson");
  revalidatePath("/quests");
  revalidatePath(`/lesson/${lessonId}`);
  return { earnedXp };
};
