import { eq, sql } from "drizzle-orm";

import db from "./drizzle";
import { dailyActivity, userProgress } from "./schema";

type ActivityDelta = {
  xp?: number;
  lessons?: number;
  reviews?: number;
  uses?: number;
};

export const recordDailyActivity = async (
  userId: string,
  activityDate: string,
  delta: ActivityDelta
) => {
  const values = {
    xp: delta.xp ?? 0,
    lessons: delta.lessons ?? 0,
    reviews: delta.reviews ?? 0,
    uses: delta.uses ?? 0,
  };
  if (Object.values(values).every((value) => value === 0)) return;

  await db
    .insert(dailyActivity)
    .values({ userId, activityDate, ...values })
    .onConflictDoUpdate({
      target: [dailyActivity.userId, dailyActivity.activityDate],
      set: {
        xp: sql`${dailyActivity.xp} + ${values.xp}`,
        lessons: sql`${dailyActivity.lessons} + ${values.lessons}`,
        reviews: sql`${dailyActivity.reviews} + ${values.reviews}`,
        uses: sql`${dailyActivity.uses} + ${values.uses}`,
      },
    });
};

/** Points for the learner and the same XP in today's activity. */
export const givePoints = async (
  userId: string,
  localDate: string,
  points: number,
  delta: Omit<ActivityDelta, "xp"> = {}
) => {
  if (points > 0)
    await db
      .update(userProgress)
      .set({ points: sql`${userProgress.points} + ${points}` })
      .where(eq(userProgress.userId, userId));
  await recordDailyActivity(userId, localDate, { ...delta, xp: points });
};
