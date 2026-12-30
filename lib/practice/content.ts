import collections from "@/content/practice/collections.json";
import grammar from "@/content/practice/grammar.json";
import listening from "@/content/practice/listening.json";
import reading from "@/content/practice/reading.json";
import { CEFR_LEVELS } from "@/lib/grammar-content";
import { seededRandom, shuffle } from "@/lib/vocab-quiz";

import type { AttemptMeta, PracticeItem } from "./types";

export type Question = {
  q: string;
  options?: string[];
  answer?: number;
  order?: string[];
};
export type ReadingText = {
  id: string;
  level: string;
  emoji: string;
  title: string;
  titleFa: string;
  text: string[];
  questions: Question[];
};
export type Dialog = Omit<ReadingText, "text"> & { lines: [string, string][] };

type Pair = { en: string; fa: string };
export type TopicPractice = {
  requires: string[];
  negative: Pair;
  ask: Pair;
  compareFa: string;
  gaps: { sentence: string; options: string[]; whyFa: string }[];
  errors: { wrong: string; right: string; whyFa: string }[];
};
export type Phrase = {
  level: string;
  en: string;
  fa: string;
  example: string;
  situation?: string;
};

export const READING = reading.texts as unknown as ReadingText[];
export const DIALOGS = listening.dialogs as unknown as Dialog[];
export const GRAMMAR = grammar.topics as unknown as Record<
  string,
  TopicPractice | undefined
>;
export const FAMILIES = collections.families;
export const PHRASES: Record<
  "collocations" | "phrasal" | "idioms",
  Phrase[]
> = {
  collocations: collections.collocations,
  phrasal: collections.phrasalVerbs,
  idioms: collections.idioms,
};

export const levelRank = (level: string) =>
  (CEFR_LEVELS as readonly string[]).indexOf(level);

/** Whole paragraphs from B1 on, single sentences below. */
export const isLongText = (text: ReadingText) =>
  levelRank(text.level) >= levelRank("B1");

export const questionItems = (
  source: { id: string; questions: Question[] },
  meta: Pick<AttemptMeta, "skill" | "kind">,
  seed: number
): PracticeItem[] => {
  const random = seededRandom(seed);
  return source.questions.map((q, i): PracticeItem => {
    const base = {
      id: `${source.id}-${i}`,
      meta: { ...meta, ref: source.id },
    };
    if (q.order)
      return {
        ...base,
        type: "order",
        hint: q.q,
        parts: q.order,
        tiles: shuffle(q.order, random),
      };
    const options = q.options ?? [];
    return {
      ...base,
      type: "choice",
      question: q.q,
      // true / false keep their order
      options: options.length > 2 ? shuffle(options, random) : options,
      answer: options[q.answer ?? 0],
    };
  });
};

export const gapItem = (
  topic: string,
  gap: TopicPractice["gaps"][number],
  id: string,
  random: () => number
): PracticeItem => ({
  id,
  type: "choice",
  meta: { skill: "grammar", kind: "gap", ref: id, topic },
  question: gap.sentence,
  options: shuffle(gap.options, random),
  answer: gap.options[0],
  sentence: gap.sentence.replace("___", gap.options[0]),
  whyFa: gap.whyFa,
});

export const grammarItems = (slug: string, seed: number): PracticeItem[] => {
  const topic = GRAMMAR[slug];
  if (!topic) return [];
  const random = seededRandom(seed);
  return [
    ...shuffle(topic.gaps, random).map((gap) =>
      gapItem(slug, gap, `${slug}-g${topic.gaps.indexOf(gap)}`, random)
    ),
    ...shuffle(topic.errors, random).map(
      (error): PracticeItem => errorItem(slug, error, topic.errors.indexOf(error))
    ),
  ];
};

export const errorItem = (
  slug: string,
  error: TopicPractice["errors"][number],
  index: number
): PracticeItem => ({
  id: `${slug}-e${index}`,
  type: "error",
  meta: {
    skill: "grammar",
    kind: "error",
    ref: `${slug}-e${index}`,
    topic: slug,
    active: true,
  },
  ...error,
});

const dayNumber = (dateKey: string) =>
  Math.floor(Date.parse(`${dateKey}T00:00:00Z`) / 86_400_000);

/** "Daily English": one text a day up to the level, the same all day. */
export const dailyText = (level: string, dateKey: string) => {
  const list = READING.filter((r) => levelRank(r.level) <= levelRank(level));
  const pool = list.length ? list : READING;
  return pool[dayNumber(dateKey) % pool.length];
};
