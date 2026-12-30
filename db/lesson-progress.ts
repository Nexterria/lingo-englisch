import { and, eq, inArray } from "drizzle-orm";

import { lessonStatuses } from "@/lib/validation";

import db from "./drizzle";
import { challengeProgress, challenges } from "./schema";

/** Is every exercise of the lesson done? */
export const isLessonCompleted = async (userId: string, lessonId: number) => {
  const statuses = lessonStatuses();
  const list = await db.query.challenges.findMany({
    columns: { id: true },
    where: statuses
      ? and(
          eq(challenges.lessonId, lessonId),
          inArray(challenges.validationStatus, statuses)
        )
      : eq(challenges.lessonId, lessonId),
    with: {
      challengeProgress: { where: eq(challengeProgress.userId, userId) },
    },
  });
  return (
    list.length > 0 &&
    list.every((item) => item.challengeProgress.some((p) => p.completed))
  );
};
