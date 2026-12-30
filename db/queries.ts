import { cache } from "react";

import { auth } from "@/lib/auth";
import { and, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { lessonStatuses } from "@/lib/validation";
import { REVIEW_ROUND, wordStage } from "@/lib/word-review";

import db from "./drizzle";
import {
  challengeProgress,
  challenges,
  courses,
  gameResults,
  grammarTopics,
  lessons,
  missionRuns,
  reviews,
  units,
  userMistakes,
  userProgress,
  words,
} from "./schema";

// Content shown in lessons, by review status (LESSON_MIN_STATUS, see
// lib/validation.ts). "c" is the alias of the challenges table in SQL.
export const statuses = lessonStatuses();
const visible = statuses
  ? sql`c.validation_status::text in (${sql.join(
      statuses.map((status) => sql`${status}`),
      sql`, `
    )})`
  : sql`true`;

const challengeColumns = {
  id: true,
  lessonId: true,
  type: true,
  question: true,
  explanation: true,
  part: true,
  order: true,
  source: true,
  originalId: true,
  validationStatus: true,
  validationNotes: true,
  importedAt: true,
} as const;

export const getCourses = cache(async () => {
  return db.query.courses.findMany();
});

export const getUserProgress = cache(async () => {
  const { userId } = await auth();

  if (!userId) return null;

  return db.query.userProgress.findFirst({
    where: eq(userProgress.userId, userId),
    with: {
      activeCourse: true,
    },
  });
});

/** Lesson ids of a course with completed state, in one SQL query. */
const getLessonStates = async (
  courseId: number,
  userId: string,
  level?: string
) => {
  const result = await db.execute<{
    lesson_id: number;
    unit_id: number;
    total: number;
    done: number;
  }>(sql`
    select l.id as lesson_id, u.id as unit_id,
      count(c.id)::int as total,
      count(p.id) filter (where p.completed)::int as done
    from ${lessons} l
    join ${units} u on u.id = l.unit_id
    left join ${challenges} c on c.lesson_id = l.id and ${visible}
    left join ${challengeProgress} p on p.challenge_id = c.id and p.user_id = ${userId}
    where u.course_id = ${courseId} ${level ? sql`and u.level = ${level}` : sql``}
    group by l.id, u.id
  `);
  return new Map(
    result.rows.map((r) => [r.lesson_id, r.total > 0 && r.done >= r.total])
  );
};

/** Number of lessons and finished lessons per level (for the level tabs). */
export const getLevelSummary = cache(async () => {
  const { userId } = await auth();
  const progress = await getUserProgress();
  if (!userId || !progress?.activeCourseId) return [];

  const result = await db.execute<{
    level: string;
    lessons: number;
    done: number;
  }>(sql`
    select level, count(*)::int as lessons, count(*) filter (where finished)::int as done
    from (
      select u.level, l.id,
        bool_and(p.completed is true) and count(c.id) > 0 as finished
      from ${lessons} l
      join ${units} u on u.id = l.unit_id
      left join ${challenges} c on c.lesson_id = l.id and ${visible}
      left join ${challengeProgress} p on p.challenge_id = c.id and p.user_id = ${userId}
      where u.course_id = ${progress.activeCourseId}
      group by u.level, l.id
    ) t
    group by level
  `);
  return result.rows;
});

export const getUnits = cache(async (level?: string) => {
  const { userId } = await auth();
  const userProgress = await getUserProgress();

  if (!userId || !userProgress?.activeCourseId) return [];

  const [data, states, tips] = await Promise.all([
    db.query.units.findMany({
      where: level
        ? and(
            eq(units.courseId, userProgress.activeCourseId),
            eq(units.level, level)
          )
        : eq(units.courseId, userProgress.activeCourseId),
      orderBy: (units, { asc }) => [asc(units.order)],
      with: {
        lessons: { orderBy: (lessons, { asc }) => [asc(lessons.order)] },
      },
    }),
    getLessonStates(userProgress.activeCourseId, userId, level),
    db.query.unitTips.findMany(),
  ]);

  return data.map((unit) => ({
    ...unit,
    tips: tips.filter(
      (tip) => tip.level === unit.level && tip.unitName === unit.title
    ),
    lessons: unit.lessons.map((lesson) => ({
      ...lesson,
      completed: states.get(lesson.id) ?? false,
    })),
  }));
});

export const getCourseById = cache(async (courseId: number) => {
  return db.query.courses.findFirst({
    where: eq(courses.id, courseId),
    with: {
      units: {
        orderBy: (units, { asc }) => [asc(units.order)],
        with: {
          lessons: {
            orderBy: (lessons, { asc }) => [asc(lessons.order)],
          },
        },
      },
    },
  });
});

export const getCourseProgress = cache(async () => {
  const { userId } = await auth();
  const userProgress = await getUserProgress();

  if (!userId || !userProgress?.activeCourseId) return null;

  // first lesson (in course order) that still has an unfinished exercise
  const result = await db.execute<{ id: number }>(sql`
    select l.id
    from ${lessons} l
    join ${units} u on u.id = l.unit_id
    where u.course_id = ${userProgress.activeCourseId}
      and exists (
        select 1 from ${challenges} c
        where c.lesson_id = l.id and ${visible}
          and not exists (
            select 1 from ${challengeProgress} p
            where p.challenge_id = c.id and p.user_id = ${userId} and p.completed
          )
      )
    order by u."order", l."order"
    limit 1
  `);

  // Continue where the learner stopped: the last lesson worked on if it is
  // not finished yet, otherwise the next unfinished lesson after it.
  const resume = userProgress.lastLessonId
    ? await db.execute<{ id: number }>(sql`
        with last as (
          select u."order" as unit_order, l."order" as lesson_order
          from ${lessons} l
          join ${units} u on u.id = l.unit_id
          where l.id = ${userProgress.lastLessonId}
            and u.course_id = ${userProgress.activeCourseId}
        )
        select l.id
        from ${lessons} l
        join ${units} u on u.id = l.unit_id, last
        where u.course_id = ${userProgress.activeCourseId}
          and (u."order", l."order") >= (last.unit_order, last.lesson_order)
          and exists (
            select 1 from ${challenges} c
            where c.lesson_id = l.id and ${visible}
              and not exists (
                select 1 from ${challengeProgress} p
                where p.challenge_id = c.id and p.user_id = ${userId} and p.completed
              )
          )
        order by u."order", l."order"
        limit 1
      `)
    : null;

  const activeLessonId = resume?.rows[0]?.id ?? result.rows[0]?.id;
  const activeLesson = activeLessonId
    ? await db.query.lessons.findFirst({
        where: eq(lessons.id, activeLessonId),
        with: { unit: true },
      })
    : undefined;

  return { activeLesson, activeLessonId };
});

export const getLesson = cache(async (id?: number) => {
  const { userId } = await auth();

  if (!userId) return null;

  const courseProgress = await getCourseProgress();
  const lessonId = id || courseProgress?.activeLessonId;

  if (!lessonId) return null;

  const data = await db.query.lessons.findFirst({
    where: eq(lessons.id, lessonId),
    with: {
      challenges: {
        columns: challengeColumns,
        where: statuses
          ? inArray(challenges.validationStatus, statuses)
          : undefined,
        orderBy: (challenges, { asc }) => [asc(challenges.order)],
        with: {
          challengeOptions: true,
          challengeProgress: {
            where: eq(challengeProgress.userId, userId),
          },
        },
      },
    },
  });

  if (!data || !data.challenges) return null;

  const normalizedChallenges = data.challenges.map((challenge) => {
    const completed =
      challenge.challengeProgress &&
      challenge.challengeProgress.length > 0 &&
      challenge.challengeProgress.every((progress) => progress.completed);

    return { ...challenge, completed };
  });

  return { ...data, challenges: normalizedChallenges };
});

export const getLessonPercentage = cache(async () => {
  const courseProgress = await getCourseProgress();

  if (!courseProgress?.activeLessonId) return 0;

  const lesson = await getLesson(courseProgress?.activeLessonId);

  if (!lesson || lesson.challenges.length === 0) return 0;

  const completedChallenges = lesson.challenges.filter(
    (challenge) => challenge.completed
  );

  return Math.round((completedChallenges.length / lesson.challenges.length) * 100);
});

const dueNow = (column: typeof reviews.dueAt | typeof userMistakes.dueAt) =>
  sql`${column} <= ${new Date().toISOString()}`;

/** One review round: a few own mistakes, then words and exercises. */
export const getDueReviews = cache(async () => {
  const { userId } = await auth();
  if (!userId) return { cards: [], mistakes: [] };

  const mistakes = await db.query.userMistakes.findMany({
    where: and(eq(userMistakes.userId, userId), dueNow(userMistakes.dueAt)),
    orderBy: (m, { asc }) => [asc(m.dueAt), asc(m.id)],
    limit: 5,
  });
  const cards = await db.query.reviews.findMany({
    where: and(eq(reviews.userId, userId), dueNow(reviews.dueAt)),
    orderBy: (reviews, { asc }) => [asc(reviews.dueAt), asc(reviews.id)],
    limit: REVIEW_ROUND - mistakes.length,
    with: {
      challenge: {
        columns: challengeColumns,
        with: { challengeOptions: true },
      },
      word: true,
    },
  });
  return { cards, mistakes };
});

export const getDueReviewCount = cache(async () => {
  const { userId } = await auth();
  if (!userId) return 0;

  const [cards, mistakes] = await Promise.all([
    db.$count(reviews, and(eq(reviews.userId, userId), dueNow(reviews.dueAt))),
    db.$count(
      userMistakes,
      and(eq(userMistakes.userId, userId), dueNow(userMistakes.dueAt))
    ),
  ]);
  return cards + mistakes;
});

/** Every learned word with how well it is known: the buildings of the city. */
export const getLearnedWords = cache(async () => {
  const { userId } = await auth();
  if (!userId) return [];
  return db
    .select({
      id: words.id,
      english: words.english,
      meaningFa: words.meaningFa,
      audioUrl: words.audioUrl,
      category: words.category,
      level: words.level,
      intervalDays: reviews.intervalDays,
      dueAt: reviews.dueAt,
      lapses: reviews.lapses,
      ease: reviews.ease,
      reps: reviews.reps,
    })
    .from(reviews)
    .innerJoin(words, eq(words.id, reviews.wordId))
    .where(and(eq(reviews.userId, userId), words.taught))
    .orderBy(reviews.id);
});

export const getMilestoneValues = cache(async () => {
  const { userId } = await auth();
  const [progress, learned, missions, bosses] = await Promise.all([
    getUserProgress(),
    getLearnedWords(),
    db.$count(
      missionRuns,
      and(eq(missionRuns.userId, userId ?? ""), eq(missionRuns.status, "won"))
    ),
    db.$count(
      gameResults,
      and(
        eq(gameResults.userId, userId ?? ""),
        eq(gameResults.game, "boss"),
        gameResults.won
      )
    ),
  ]);
  return {
    points: progress?.points ?? 0,
    kept: learned.filter((w) => wordStage(w.intervalDays) === "kept").length,
    missions,
    bosses,
  };
});

export const getGrammarTopics = cache(async (query?: string) => {
  const q = query?.trim();
  return db.query.grammarTopics.findMany({
    where: q
      ? or(
          ilike(grammarTopics.titleEn, `%${q}%`),
          ilike(grammarTopics.titleFa, `%${q}%`),
          ilike(grammarTopics.titleDe, `%${q}%`),
          ilike(grammarTopics.summaryFa, `%${q}%`)
        )
      : undefined,
    orderBy: (topic, { asc }) => [
      sql`array_position(array['A1','A2','B1','B2','C1','C2'], ${topic.level})`,
      asc(topic.titleEn),
    ],
    with: {
      examples: true,
    },
  });
});

export const getGrammarTopicBySlug = cache(async (slug: string) => {
  return db.query.grammarTopics.findFirst({
    where: eq(grammarTopics.slug, slug),
    with: {
      examples: true,
      mistakes: true,
    },
  });
});

export const getGrammarPracticeChallenges = cache(
  async (slug: string, limit = 8) => {
    const { userId } = await auth();
    if (!userId) return null;

    const topic = await db.query.grammarTopics.findFirst({
      where: eq(grammarTopics.slug, slug),
    });
    if (!topic) return null;

    const list = await db.query.challenges.findMany({
      where: and(
        eq(challenges.grammarTopicId, topic.id),
        statuses ? inArray(challenges.validationStatus, statuses) : undefined
      ),
      orderBy: (challenge, { asc }) => [asc(challenge.order), asc(challenge.id)],
      limit: Math.max(1, Math.min(limit, 20)),
      with: {
        challengeOptions: true,
        challengeProgress: {
          where: eq(challengeProgress.userId, userId),
        },
      },
    });

    return {
      topic,
      challenges: list.map((challenge) => ({
        ...challenge,
        completed:
          challenge.challengeProgress.length > 0 &&
          challenge.challengeProgress.every((entry) => entry.completed),
      })),
    };
  }
);
