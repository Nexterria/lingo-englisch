"use server";

import { auth, currentUser } from "@/lib/auth";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { MAX_HEARTS, POINTS_TO_REFILL } from "@/constants";
import { recordDailyActivity } from "@/db/daily-activity";
import db from "@/db/drizzle";
import { isLessonCompleted } from "@/db/lesson-progress";
import { getCourseById, getUserProgress } from "@/db/queries";
import { updateChallengeReview } from "@/db/reviews";
import { challengeProgress, challenges, userProgress } from "@/db/schema";
import { recordWordAnswer } from "@/db/word-reviews";
import { isDateKey } from "@/lib/daily-date";
import { exerciseWord } from "@/lib/word-review";

export const upsertUserProgress = async (courseId: number) => {
  const { userId } = await auth();
  const user = await currentUser();

  if (!userId || !user) throw new Error("Unauthorized.");

  const course = await getCourseById(courseId);

  if (!course) throw new Error("Course not found.");

  if (!course.units.length || !course.units[0].lessons.length)
    throw new Error("Course is empty.");

  const existingUserProgress = await getUserProgress();

  if (existingUserProgress) {
    await db
      .update(userProgress)
      .set({
        activeCourseId: courseId,
        userName: user.firstName || "User",
        userImageSrc: user.imageUrl,
      })
      .where(eq(userProgress.userId, userId));

    revalidatePath("/courses");
    revalidatePath("/learn");
    return;
  }

  await db.insert(userProgress).values({
    userId,
    activeCourseId: courseId,
    userName: user.firstName || "User",
    userImageSrc: user.imageUrl,
  });

  revalidatePath("/courses");
  revalidatePath("/learn");
};

/**
 * A wrong answer. The first time the question just moves to the end of the
 * lesson; wrong again at the end (finalTry) it goes into the review and
 * counts as done, so the lesson can still be finished.
 */
export const reduceHearts = async (
  challengeId: number,
  finalTry = false,
  localDate?: string
) => {
  const { userId } = await auth();

  if (!userId) throw new Error("Unauthorized.");

  const currentUserProgress = await getUserProgress();

  const challenge = await db.query.challenges.findFirst({
    columns: { lessonId: true, type: true, part: true, question: true },
    where: eq(challenges.id, challengeId),
    with: { challengeOptions: true },
  });

  if (!challenge) throw new Error("Challenge not found.");

  const lessonId = challenge.lessonId;

  const existingChallengeProgress = await db.query.challengeProgress.findFirst({
    where: and(
      eq(challengeProgress.userId, userId),
      eq(challengeProgress.challengeId, challengeId)
    ),
  });

  const isPractice = !!existingChallengeProgress;

  if (!currentUserProgress) throw new Error("User progress not found.");
  const word = exerciseWord(
    challenge.type,
    challenge.part,
    challenge.question,
    challenge.challengeOptions
  );
  const wordSaved = word ? await recordWordAnswer(userId, word, false) : false;

  if (finalTry) {
    if (!wordSaved) await updateChallengeReview(userId, challengeId, false);
    await db
      .insert(challengeProgress)
      .values({ userId, challengeId, completed: true })
      .onConflictDoUpdate({
        target: [challengeProgress.userId, challengeProgress.challengeId],
        set: { completed: true },
      });
    // the last exercise can also end with a wrong answer: the lesson is
    // finished all the same
    if (
      !isPractice &&
      localDate &&
      isDateKey(localDate) &&
      (await isLessonCompleted(userId, lessonId))
    )
      await recordDailyActivity(userId, localDate, { lessons: 1 });
  }

  if (isPractice) {
    revalidatePath("/review");
    return { error: "practice" };
  }

  // at 0 hearts you can keep going; correct answers fill them up again
  await db
    .update(userProgress)
    .set({
      hearts: Math.max(currentUserProgress.hearts - 1, 0),
    })
    .where(eq(userProgress.userId, userId));

  revalidatePath("/shop");
  revalidatePath("/learn");
  revalidatePath("/review");
  revalidatePath("/quests");
  revalidatePath(`/lesson/${lessonId}`);
};

export const refillHearts = async () => {
  const currentUserProgress = await getUserProgress();

  if (!currentUserProgress) throw new Error("User progress not found.");
  if (currentUserProgress.hearts === MAX_HEARTS)
    throw new Error("Hearts are already full.");
  if (currentUserProgress.points < POINTS_TO_REFILL)
    throw new Error("Not enough points.");

  await db
    .update(userProgress)
    .set({
      hearts: MAX_HEARTS,
      points: currentUserProgress.points - POINTS_TO_REFILL,
    })
    .where(eq(userProgress.userId, currentUserProgress.userId));

  revalidatePath("/shop");
  revalidatePath("/learn");
  revalidatePath("/quests");
};
