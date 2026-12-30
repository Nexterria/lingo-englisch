/**
 * Spaced repetition for words and own mistakes. Every learned word comes
 * back after 1, 6, 15, 38 … days (lib/srs.ts), each time a little harder:
 * recognise it, find it, hear it, then write it. Pure, so it can be tested.
 */
import { normalizeAnswer } from "./answer";
import type { SrsResult } from "./srs";
import {
  mainMeaning,
  shuffle,
  type QuizWord,
  type VocabChallenge,
  type VocabText,
} from "./vocab-quiz";

/** Cards in one round, also the review part of the daily mission. */
export const REVIEW_ROUND = 15;

/** From this gap on a word counts as kept: it was still known a week later. */
export const KEPT_DAYS = 15;
export const GROWING_DAYS = 6;

export type WordStage = "new" | "growing" | "kept";

export const wordStage = (intervalDays: number): WordStage =>
  intervalDays >= KEPT_DAYS
    ? "kept"
    : intervalDays >= GROWING_DAYS
      ? "growing"
      : "new";

/** Due in the early morning, so "tomorrow" does not depend on the hour. */
export const dueText = ({ dueAt, intervalDays }: SrsResult) => {
  const due = new Date(dueAt);
  if (intervalDays > 0) due.setUTCHours(3, 0, 0, 0);
  return due.toISOString();
};

type Option = { text: string; correct: boolean };

/**
 * The English word an exercise is about, or null (sentences, grammar, gap
 * texts, matching). Only these answers count for the word itself.
 */
export const exerciseWord = (
  type: string,
  part: string | null,
  question: string,
  options: Option[]
) => {
  if (part !== "vocabulary" && part !== "spelling") return null;
  const word =
    type === "ASSIST"
      ? question
      : ["SELECT", "LISTEN", "TYPE", "LISTEN_TYPE"].includes(type)
        ? options.find((o) => o.correct)?.text
        : undefined;
  const clean = word?.trim().toLowerCase();
  return clean && /^[a-z][a-z' -]*$/.test(clean) ? clean : null;
};

export type ReviewChallenge = Omit<VocabChallenge, "type"> & {
  type: VocabChallenge["type"] | "ASSIST" | "ORDER";
  reviewId: number;
  reviewKind: "word" | "mistake";
};

const base = {
  lessonId: 0,
  part: null,
  source: null,
  originalId: null,
  validationStatus: "unverified" as const,
  validationNotes: null,
  importedAt: new Date(0),
  completed: false,
};

/** Options as the quiz wants them, with ids of their own (negative). */
const toOptions = (
  challengeId: number,
  list: { text: string; correct: boolean; audioSrc?: string | null }[],
  ordered = false
) =>
  list.map((option, i) => ({
    id: challengeId * 100 - i,
    challengeId,
    text: option.text,
    correct: option.correct,
    imageSrc: null,
    audioSrc: option.audioSrc ?? null,
    position: ordered && option.correct ? i : -1,
  }));

/** Up to `count` wrong words: another meaning, no meaning twice. */
export const pickWrong = <T extends QuizWord>(
  word: QuizWord,
  pool: T[],
  random: () => number,
  count = 3
) => {
  const taken = new Set([normalizeAnswer(mainMeaning(word.meaningFa))]);
  const all = word.meaningFa.split(/[،,؛;/]/).map(normalizeAnswer);
  const wrong: T[] = [];
  for (const other of shuffle(pool, random)) {
    if (wrong.length === count) break;
    const fa = normalizeAnswer(mainMeaning(other.meaningFa));
    if (!fa || taken.has(fa) || all.includes(fa)) continue;
    // synonyms would be right as well ("small" / "little")
    if (
      other.meaningFa
        .split(/[،,؛;/]/)
        .some((m) => all.includes(normalizeAnswer(m)))
    )
      continue;
    if (other.english.toLowerCase() === word.english.toLowerCase()) continue;
    taken.add(fa);
    wrong.push(other);
  }
  return wrong;
};

export const wordChallenge = (
  review: { id: number; reps: number },
  word: QuizWord,
  pool: QuizWord[],
  text: VocabText,
  random: () => number,
  order: number
): ReviewChallenge => {
  const id = -review.id;
  const wrong = pickWrong(word, pool, random);
  const fa = word.meaningFa;
  const common = {
    ...base,
    id,
    order,
    explanation: `${word.english}: ${word.meaningFa}`,
    wordId: word.id,
    reviewId: review.id,
    reviewKind: "word" as const,
  };
  const speak = (afterCheck: boolean) => ({
    text: word.english,
    audioSrc: word.audioUrl,
    afterCheck,
  });
  const english = () =>
    toOptions(
      id,
      shuffle([word, ...wrong], random).map((w) => ({
        text: w.english,
        correct: w === word,
        audioSrc: w.audioUrl,
      }))
    );

  if (review.reps <= 1)
    return {
      ...common,
      type: "ASSIST",
      question: word.english,
      speak: speak(false),
      challengeOptions: toOptions(
        id,
        shuffle([word, ...wrong], random).map((w) => ({
          text: w === word ? fa : w.meaningFa,
          correct: w === word,
        }))
      ),
    };
  if (review.reps === 2)
    return {
      ...common,
      type: "SELECT",
      question: text.wordFor(fa),
      speak: speak(true),
      challengeOptions: english(),
    };
  if (review.reps === 3)
    return {
      ...common,
      type: "LISTEN",
      question: text.wordFor(fa),
      speak: speak(true),
      challengeOptions: english(),
    };
  return {
    ...common,
    type: "TYPE",
    question: text.typeWord(fa),
    speak: speak(true),
    challengeOptions: toOptions(id, [
      { text: word.english, correct: true, audioSrc: word.audioUrl },
    ]),
  };
};

/* ---------- own mistakes ---------- */

const LONG_FORMS: [RegExp, string][] = [
  [/\bcan't\b/gi, "can not"],
  [/\bcannot\b/gi, "can not"],
  [/\bwon't\b/gi, "will not"],
  [/n't\b/gi, " not"],
  [/\bI'm\b/gi, "I am"],
  [/'re\b/gi, " are"],
  [/'ve\b/gi, " have"],
  [/'ll\b/gi, " will"],
];

/** "I don't" = "I do not": both are right when writing. */
export const longForm = (sentence: string) =>
  LONG_FORMS.reduce(
    (text, [short, long]) => text.replace(short, long),
    sentence.replaceAll("’", "'")
  );

const LATIN = /[A-Za-z]/;
const PERSIAN = /[\u0600-\u06FF]/;
const wordsOf = (sentence: string) =>
  sentence
    .split(/\s+/)
    .map((w) => w.replace(/^[("“”']+|[.,!?;:)"“”]+$/g, ""))
    .filter(Boolean);

/** A mistake that makes a good exercise: one short English sentence whose
    correction changes words, not only commas and capitals. */
export const usableMistake = (wrong: unknown, right: unknown) => {
  if (typeof wrong !== "string" || typeof right !== "string") return false;
  const count = wordsOf(right).length;
  return (
    LATIN.test(wrong) &&
    LATIN.test(right) &&
    !PERSIAN.test(wrong + right) &&
    !/[äöüß]/i.test(right) &&
    count >= 2 &&
    count <= 14 &&
    wrong.length <= 200 &&
    normalizeAnswer(longForm(wrong)) !== normalizeAnswer(longForm(right))
  );
};

export type MistakeText = {
  whichIsRight: string;
  buildRight: (wrong: string) => string;
  writeRight: (wrong: string) => string;
};

export const mistakeChallenge = (
  mistake: {
    id: number;
    reps: number;
    wrong: string;
    right: string;
    why: string | null;
  },
  text: MistakeText,
  random: () => number,
  order: number
): ReviewChallenge => {
  const id = -(1_000_000 + mistake.id);
  const common = {
    ...base,
    id,
    order,
    explanation: mistake.why || null,
    reviewId: mistake.id,
    reviewKind: "mistake" as const,
  };
  if (mistake.reps === 0)
    return {
      ...common,
      type: "SELECT",
      question: text.whichIsRight,
      challengeOptions: toOptions(
        id,
        shuffle(
          [
            { text: mistake.right, correct: true },
            { text: mistake.wrong, correct: false },
          ],
          random
        )
      ),
    };
  if (mistake.reps === 1) {
    const right = wordsOf(mistake.right);
    const known = new Set(right.map((w) => w.toLowerCase()));
    const extra = [...new Set(wordsOf(mistake.wrong))]
      .filter((w) => !known.has(w.toLowerCase()))
      .slice(0, 3);
    return {
      ...common,
      type: "ORDER",
      question: text.buildRight(mistake.wrong),
      // `position` keeps the right order, the tiles are shown mixed
      challengeOptions: shuffle(
        toOptions(
          id,
          [
            ...right.map((w) => ({ text: w, correct: true })),
            ...extra.map((w) => ({ text: w, correct: false })),
          ],
          true
        ),
        random
      ),
    };
  }
  return {
    ...common,
    type: "TYPE",
    question: text.writeRight(mistake.wrong),
    challengeOptions: toOptions(
      id,
      [...new Set([mistake.right, longForm(mistake.right)])].map((t) => ({
        text: t,
        correct: true,
      }))
    ),
  };
};
