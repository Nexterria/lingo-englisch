"use server";

import { and, eq, gte, lte } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import db from "@/db/drizzle";
import { dailyActivity, userProgress } from "@/db/schema";
import { auth } from "@/lib/auth";
import { isDateKey, shiftDateKey } from "@/lib/daily-date";

const requireDateKey = (value: string) => {
  if (!isDateKey(value)) throw new Error("Invalid local date.");
};

export const getDailyActivity = async (localDate: string) => {
  requireDateKey(localDate);
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized.");

  const start = shiftDateKey(localDate, -13);
  const rows = await db
    .select()
    .from(dailyActivity)
    .where(
      and(
        eq(dailyActivity.userId, userId),
        gte(dailyActivity.activityDate, start),
        lte(dailyActivity.activityDate, localDate)
      )
    );
  const byDate = new Map(rows.map((row) => [row.activityDate, row]));

  return Array.from({ length: 14 }, (_, index) => {
    const date = shiftDateKey(start, index);
    const row = byDate.get(date);
    return {
      date,
      xp: row?.xp ?? 0,
      lessons: row?.lessons ?? 0,
      reviews: row?.reviews ?? 0,
    };
  });
};

export const getStreak = async (localDate: string) => {
  requireDateKey(localDate);
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized.");

  const rows = await db
    .select({
      date: dailyActivity.activityDate,
      xp: dailyActivity.xp,
      lessons: dailyActivity.lessons,
      reviews: dailyActivity.reviews,
    })
    .from(dailyActivity)
    .where(
      and(
        eq(dailyActivity.userId, userId),
        gte(dailyActivity.activityDate, shiftDateKey(localDate, -366)),
        lte(dailyActivity.activityDate, localDate)
      )
    );
  const activeDates = new Set(
    rows
      .filter((row) => row.xp > 0 || row.lessons > 0 || row.reviews > 0)
      .map((row) => row.date)
  );
  let date = activeDates.has(localDate)
    ? localDate
    : shiftDateKey(localDate, -1);
  let streak = 0;
  while (activeDates.has(date)) {
    streak++;
    date = shiftDateKey(date, -1);
  }
  return streak;
};

export const getDailyGoalStatus = async (localDate: string) => {
  requireDateKey(localDate);
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized.");

  const [progress, activity] = await Promise.all([
    db.query.userProgress.findFirst({
      where: eq(userProgress.userId, userId),
      columns: { dailyGoal: true },
    }),
    db.query.dailyActivity.findFirst({
      where: and(
        eq(dailyActivity.userId, userId),
        eq(dailyActivity.activityDate, localDate)
      ),
      columns: { xp: true },
    }),
  ]);
  if (!progress) throw new Error("User progress not found.");
  const xp = activity?.xp ?? 0;
  return { xp, goal: progress.dailyGoal, reached: xp >= progress.dailyGoal };
};

export const setDailyGoal = async (goal: number) => {
  if (![10, 20, 30, 50].includes(goal))
    throw new Error("Daily goal must be 10, 20, 30, or 50 XP.");
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized.");

  await db
    .update(userProgress)
    .set({ dailyGoal: goal })
    .where(eq(userProgress.userId, userId));

  revalidatePath("/settings");
  revalidatePath("/learn");
  revalidatePath("/quests");
};
