import { sql } from "drizzle-orm";

import db from "./drizzle";
import { dailyActivity } from "./schema";

type ActivityDelta = {
  xp?: number;
  lessons?: number;
  reviews?: number;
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
      },
    });
};
