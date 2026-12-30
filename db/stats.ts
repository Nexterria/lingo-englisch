import { cache } from "react";

import { and, eq, like } from "drizzle-orm";

import { getStreak } from "@/actions/daily-activity";
import { auth } from "@/lib/auth";
import { shiftDateKey } from "@/lib/daily-date";
import { accuracyOf } from "@/lib/practice/progress";
import { reached, type RewardValues } from "@/lib/practice/rewards";
import { serverDateKey } from "@/lib/practice/seed";
import { SKILLS } from "@/lib/skills";
import { wordStage } from "@/lib/word-review";

import db from "./drizzle";
import { getAttempts, getGrammarTree } from "./practice";
import { getLearnedWords, getLevelSummary, getUserProgress } from "./queries";
import { gameResults, userAchievements } from "./schema";

/** The last 7 days: minutes per skill and day, from saved answers. */
export const getWeek = cache(async () => {
  const rows = await getAttempts();
  const today = serverDateKey();
  const days = Array.from({ length: 7 }, (_, i) => shiftDateKey(today, i - 6));
  const own = rows.filter((r) => r.activityDate >= days[0]);
  return {
    first: rows[0]?.activityDate ?? null,
    answers: own.length,
    accuracy: accuracyOf(own),
    minutes: own.reduce((sum, r) => sum + r.ms, 0) / 60_000,
    days: days.map((date) => ({
      date,
      minutes: SKILLS.map(
        (skill) =>
          own
            .filter((r) => r.activityDate === date && r.skill === skill)
            .reduce((sum, r) => sum + r.ms, 0) / 60_000
      ),
    })),
  };
});

export const getRewards = cache(async () => {
  const userId = (await auth()).userId ?? "";
  const [progress, learned, levels, streak, rows, tree, finals] =
    await Promise.all([
      getUserProgress(),
      getLearnedWords(),
      getLevelSummary(),
      getStreak(serverDateKey()),
      getAttempts(),
      getGrammarTree(),
      db.$count(
        gameResults,
        and(
          eq(gameResults.userId, userId),
          eq(gameResults.game, "final"),
          gameResults.won,
          like(gameResults.topic, "%|%")
        )
      ),
    ]);
  const refs = (kind: string) =>
    new Set(rows.filter((r) => r.kind === kind).map((r) => r.ref)).size;
  const values: RewardValues = {
    points: progress?.points ?? 0,
    kept: learned.filter((w) => wordStage(w.intervalDays) === "kept").length,
    lessons: levels.reduce((sum, l) => sum + l.done, 0),
    streak,
    texts: refs("reading"),
    situations: refs("situation"),
    safeTopics: tree.filter((node) => node.state === "safe").length,
    spoken: rows.filter((r) => r.kind === "shadowing").length,
    diary: refs("diary"),
    finals,
  };
  const earned = await db
    .select({ key: userAchievements.key })
    .from(userAchievements)
    .where(eq(userAchievements.userId, userId));
  const have = new Set(earned.map((e) => e.key));
  const fresh = reached(values).filter((key) => !have.has(key));
  if (fresh.length)
    await db
      .insert(userAchievements)
      .values(fresh.map((key) => ({ userId, key })))
      .onConflictDoNothing();
  // once earned it stays, even when a streak ends
  return { values, earned: new Set([...have, ...fresh]) };
});
