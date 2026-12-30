import { cache } from "react";

import { and, asc, eq, gte, inArray, sql } from "drizzle-orm";

import { auth } from "@/lib/auth";
import { shiftDateKey } from "@/lib/daily-date";
import { GRAMMAR, levelRank } from "@/lib/practice/content";
import {
  accuracyOf,
  topicPassed,
  topicState,
  weakTopics,
  type AttemptRow,
} from "@/lib/practice/progress";
import { SKILLS } from "@/lib/skills";
import { FUNCTION_WORDS } from "@/scripts/import/function-words";

import db from "./drizzle";
import { getCourseProgress, getLearnedWords } from "./queries";
import {
  aiExercises,
  challengeProgress,
  challenges,
  exerciseAttempts,
  glossaryForms,
  grammarTopics,
} from "./schema";

const me = async () => (await auth()).userId ?? "";

/** Level of the lesson the learner is working on. */
export const getLearnerLevel = cache(
  async () => (await getCourseProgress())?.activeLesson?.unit.level ?? "A1"
);

/** The last 180 days of answers, oldest first. */
export const getAttempts = cache(async () => {
  const from = shiftDateKey(new Date().toISOString().slice(0, 10), -180);
  return db
    .select({
      skill: exerciseAttempts.skill,
      kind: exerciseAttempts.kind,
      ref: exerciseAttempts.ref,
      topic: exerciseAttempts.topic,
      term: exerciseAttempts.term,
      active: exerciseAttempts.active,
      correct: exerciseAttempts.correct,
      ms: exerciseAttempts.ms,
      activityDate: exerciseAttempts.activityDate,
    })
    .from(exerciseAttempts)
    .where(
      and(
        eq(exerciseAttempts.userId, await me()),
        gte(exerciseAttempts.activityDate, from)
      )
    )
    .orderBy(asc(exerciseAttempts.id));
});

export const getSkillStats = cache(async () => {
  const rows = await getAttempts();
  return SKILLS.map((skill) => {
    const own = rows.filter((r) => r.skill === skill);
    return { skill, answers: own.length, accuracy: accuracyOf(own) };
  });
});

/** Things with at least one saved answer: read texts, done dialogues … */
export const getDoneRefs = cache(async (kind: string) => {
  const rows = await getAttempts();
  return new Set(rows.filter((r) => r.kind === kind).map((r) => r.ref));
});

export const getGrammarTree = cache(async () => {
  const [topics, rows] = await Promise.all([
    db
      .select({
        slug: grammarTopics.slug,
        level: grammarTopics.level,
        titleFa: grammarTopics.titleFa,
        titleDe: grammarTopics.titleDe,
        summaryFa: grammarTopics.summaryFa,
      })
      .from(grammarTopics),
    getAttempts(),
  ]);
  const answers = new Map<string, AttemptRow[]>();
  for (const row of rows)
    if (row.topic)
      answers.set(row.topic, [...(answers.get(row.topic) ?? []), row]);
  const known = new Set(topics.map((topic) => topic.slug));
  return topics
    .map((topic) => {
      const own = answers.get(topic.slug) ?? [];
      const requires = (GRAMMAR[topic.slug]?.requires ?? []).filter((r) =>
        known.has(r)
      );
      const missing = requires.filter(
        (slug) => !topicPassed(answers.get(slug) ?? [])
      );
      return {
        ...topic,
        requires,
        missing,
        answers: own.length,
        accuracy: accuracyOf(own.slice(-10)),
        state: topicState(own, missing.length === 0),
      };
    })
    .sort((a, b) => levelRank(a.level) - levelRank(b.level));
});
export type GrammarNode = Awaited<ReturnType<typeof getGrammarTree>>[number];

/** Weak topics with their titles, worst first. */
export const getWeakTopics = cache(async () => {
  const [rows, tree] = await Promise.all([getAttempts(), getGrammarTree()]);
  return weakTopics(rows, 10)
    .flatMap((weak) => {
      const topic = tree.find((node) => node.slug === weak.topic);
      return topic ? [{ ...topic, ...weak }] : [];
    })
    .slice(0, 3);
});

/** Sentences from finished lessons: only words the learner has met. */
export const getKnownSentences = cache(async () => {
  const list = await db.query.challenges.findMany({
    columns: { id: true, question: true },
    where: and(
      eq(challenges.type, "ORDER"),
      inArray(
        challenges.id,
        db
          .select({ id: challengeProgress.challengeId })
          .from(challengeProgress)
          .where(
            and(
              eq(challengeProgress.userId, await me()),
              eq(challengeProgress.completed, true)
            )
          )
      )
    ),
    with: { challengeOptions: true },
    orderBy: sql`random()`,
    limit: 60,
  });
  const seen = new Set<string>();
  return list.flatMap((c) => {
    // the question is the Persian translation (old exercises: an instruction)
    if (!/[\u0600-\u06FF]/.test(c.question) || /[A-Za-z]/.test(c.question))
      return [];
    const parts = c.challengeOptions
      .filter((o) => o.correct)
      .sort((a, b) => a.position - b.position)
      .map((o) => o.text);
    const plain = parts.join(" ").replace(/\s+([.,!?])/g, "$1");
    // the tiles have no full stop; the Persian sentence shows a question
    const en = /[.!?]$/.test(plain)
      ? plain
      : plain + (c.question.includes("؟") ? "?" : ".");
    if (parts.length < 3 || seen.has(en)) return [];
    seen.add(en);
    return [{ id: String(c.id), en, fa: c.question, parts }];
  });
});

/** Everything the learner has met: learned words, their forms, small words. */
export const getKnownWords = cache(async () => {
  const learned = (await getLearnedWords()).map((w) => w.english.toLowerCase());
  const forms = learned.length
    ? await db
        .select({ form: glossaryForms.form })
        .from(glossaryForms)
        .where(inArray(glossaryForms.term, learned))
    : [];
  return new Set([
    ...learned.flatMap((w) => w.split(" ")),
    ...forms.map((f) => f.form.toLowerCase()),
    ...Object.keys(FUNCTION_WORDS),
  ]);
});

/** Words of a text the learner has not met yet (names do not count). */
export const newWordsIn = (sentences: string[], known: ReadonlySet<string>) => {
  const out = new Set<string>();
  for (const sentence of sentences)
    for (const [i, raw] of sentence.split(/[\s–-]+/).entries()) {
      const word = raw.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, "");
      if (!word || (i > 0 && /^[A-Z]/.test(word))) continue;
      const base = word.toLowerCase().replace(/['’](s|m|re|ll|ve|d|t)$/, "");
      const plain = [base, base.replace(/s$/, ""), base.replace(/n$/, "")];
      if (!plain.some((w) => known.has(w))) out.add(base);
    }
  return [...out];
};

export const getKeptAiExercises = cache(async (topic: string) =>
  db
    .select()
    .from(aiExercises)
    .where(
      and(eq(aiExercises.userId, await me()), eq(aiExercises.topic, topic))
    )
);
