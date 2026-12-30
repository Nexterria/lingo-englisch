"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { givePoints, recordDailyActivity } from "@/db/daily-activity";
import db from "@/db/drizzle";
import { createWordReview } from "@/db/reviews";
import {
  challenges,
  exerciseAttempts,
  gameResults,
  grammarTopics,
  units,
  words,
} from "@/db/schema";
import { saveMistake } from "@/lib/ai/mistakes";
import { auth } from "@/lib/auth";
import { isDateKey } from "@/lib/daily-date";
import { exerciseSkill, isSkill } from "@/lib/skills";
import { mostlySame } from "@/lib/practice/diff";
import type { AttemptMeta } from "@/lib/practice/types";
import { situationById } from "@/lib/practice/situations";
import { exerciseWord, usableMistake } from "@/lib/word-review";

const PRACTICE_XP = 5;
const SITUATION_XP = 20;
/** A phone left on the table is not learning time. */
const MAX_MS = 120_000;

const learner = async (localDate: string) => {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized.");
  if (!isDateKey(localDate)) throw new Error("Invalid local date.");
  return userId;
};

const time = (ms: number) =>
  Number.isFinite(ms) ? Math.round(Math.min(Math.max(ms, 0), MAX_MS)) : 0;
const short = (text: string | undefined, max = 120) =>
  typeof text === "string" && text ? text.slice(0, max) : null;

/**
 * One answer in a lesson, the review or the vocabulary quiz. Points and
 * repetition have their own actions; this only keeps the answer itself.
 */
export const logExercise = async (
  input: {
    kind: "lesson" | "review" | "vocab" | "test";
    challengeId: number | null;
    wordId: number | null;
    /** review and quiz cards are made on the fly: what the card asked for */
    type: string;
    correct: boolean;
    ms: number;
  },
  localDate: string
) => {
  const userId = await learner(localDate);
  if (!["lesson", "review", "vocab", "test"].includes(input.kind))
    throw new Error("Invalid kind.");
  const challenge = input.challengeId
    ? await db.query.challenges.findFirst({
        where: eq(challenges.id, input.challengeId),
        with: { challengeOptions: true },
      })
    : undefined;
  const [topic] = challenge?.grammarTopicId
    ? await db
        .select({ slug: grammarTopics.slug })
        .from(grammarTopics)
        .where(eq(grammarTopics.id, challenge.grammarTopicId))
    : [];
  const [word] = input.wordId
    ? await db
        .select({ english: words.english })
        .from(words)
        .where(eq(words.id, input.wordId))
    : [];
  await db.insert(exerciseAttempts).values({
    userId,
    activityDate: localDate,
    ...exerciseSkill(challenge?.type ?? input.type, challenge?.part),
    kind: input.kind,
    topic: topic?.slug ?? null,
    term:
      word?.english ??
      (challenge
        ? exerciseWord(
            challenge.type,
            challenge.part,
            challenge.question,
            challenge.challengeOptions
          )
        : null) ??
      null,
    correct: !!input.correct,
    ms: time(input.ms),
  });
};

/** One answer in "Üben": kept, 5 points when right, else for the mistakes. */
export const answerPractice = async (
  meta: AttemptMeta,
  correct: boolean,
  ms: number,
  localDate: string,
  mistake?: { wrong: string; right: string; why?: string }
) => {
  const userId = await learner(localDate);
  if (!isSkill(meta.skill) || !/^[a-z-]{2,20}$/.test(meta.kind))
    throw new Error("Invalid answer.");
  await db.insert(exerciseAttempts).values({
    userId,
    activityDate: localDate,
    skill: meta.skill,
    kind: meta.kind,
    ref: short(meta.ref) ?? "",
    topic: short(meta.topic),
    term: short(meta.term),
    active: !!meta.active,
    correct: !!correct,
    ms: time(ms),
  });
  if (correct) await givePoints(userId, localDate, PRACTICE_XP);
  else if (
    mistake &&
    usableMistake(mistake.wrong, mistake.right) &&
    // a dictation that was not understood at all is no mistake to practise
    (meta.kind !== "dictation" || mostlySame(mistake.right, mistake.wrong))
  )
    await saveMistake(userId, mistake, "practice", new Date());
};

/** A finished round counts for the daily mission. */
export const finishPractice = async (localDate: string) => {
  const userId = await learner(localDate);
  await recordDailyActivity(userId, localDate, { uses: 1 });
  revalidatePath("/practice");
};

export const finishSituation = async (
  id: string,
  helped: number,
  localDate: string
) => {
  const userId = await learner(localDate);
  const situation = situationById(id);
  if (!situation) throw new Error("Situation not found.");
  await db.insert(exerciseAttempts).values({
    userId,
    activityDate: localDate,
    skill: "speaking",
    kind: "situation",
    ref: id,
    active: true,
    correct: helped === 0,
  });
  for (const term of situation.words) await addTerm(userId, term);
  await givePoints(userId, localDate, SITUATION_XP, { uses: 1 });
  revalidatePath("/situations");
};

const addTerm = async (userId: string, term: string) => {
  const [word] = await db
    .select({ id: words.id })
    .from(words)
    .where(and(sql`lower(${words.english}) = ${term.toLowerCase()}`, words.taught))
    .limit(1);
  if (word) await createWordReview(userId, word.id);
  return !!word;
};

/** Result of a unit test or the sentence duel. */
export const finishTest = async (
  game: "checkpoint" | "final" | "builder",
  unitId: number | null,
  score: number,
  won: boolean,
  localDate: string
) => {
  const userId = await learner(localDate);
  if (!["checkpoint", "final", "builder"].includes(game))
    throw new Error("Invalid test.");
  const [unit] = unitId
    ? await db.select().from(units).where(eq(units.id, unitId))
    : [];
  if (game !== "builder" && !unit) throw new Error("Unit not found.");
  await db.insert(gameResults).values({
    userId,
    game,
    topic: unit ? `${unit.level}|${unit.title}` : "",
    score: Math.max(0, Math.min(Math.round(score), 100)),
    won,
  });
  await recordDailyActivity(userId, localDate, { uses: 1 });
  revalidatePath("/learn");
};
