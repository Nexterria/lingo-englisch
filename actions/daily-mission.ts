"use server";

import { and, eq } from "drizzle-orm";
import { after } from "next/server";

import db from "@/db/drizzle";
import { getCourseProgress, getDueReviewCount } from "@/db/queries";
import { dailyActivity } from "@/db/schema";
import { collectMistakes } from "@/lib/ai/mistakes";
import { auth } from "@/lib/auth";
import { isDateKey } from "@/lib/daily-date";
import { planDailyMission } from "@/lib/daily-mission";

export const getDailyMission = async (localDate: string) => {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized.");
  if (!isDateKey(localDate)) throw new Error("Invalid local date.");
  const [due, course, today] = await Promise.all([
    getDueReviewCount(),
    getCourseProgress(),
    db.query.dailyActivity.findFirst({
      where: and(
        eq(dailyActivity.userId, userId),
        eq(dailyActivity.activityDate, localDate)
      ),
    }),
  ]);
  after(() => collectMistakes(userId));
  const lesson = course?.activeLesson;
  return planDailyMission({
    due,
    reviews: today?.reviews ?? 0,
    lessons: today?.lessons ?? 0,
    uses: today?.uses ?? 0,
    nextLesson: lesson ? { id: lesson.id, title: lesson.title } : null,
  });
};
