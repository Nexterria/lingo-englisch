/**
 * Which words does the learner know in a lesson, and does a practice
 * sentence use only those? The words of all earlier lessons, the words of
 * the lesson itself and small function words count as known, with their
 * forms (need / needs / needed).
 */
import { FUNCTION_WORDS } from "./function-words";
import { levelIndex, type ExerciseRow } from "./rows";
import { grammarLevel } from "./sentence-grammar";

/** Longest practice sentence per level, in words. */
export const MAX_SENTENCE_WORDS: Record<string, number> = {
  A1: 6,
  A2: 8,
  B1: 10,
  B2: 14,
  C1: 14,
  C2: 14,
};

// Entries with a part of speech ("tired", "married") are normal vocabulary
// that openjam lists wrongly, so they are not known from the start.
const SMALL_WORDS = Object.entries(FUNCTION_WORDS)
  .filter(([, { pos }]) => !pos)
  .map(([word]) => word);

const NUMBER_WORDS = new Set(
  `zero one two three four five six seven eight nine ten eleven twelve
  thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty
  forty fifty sixty seventy eighty ninety hundred thousand million`.split(/\s+/)
);

const IRREGULAR_CONTRACTIONS: Record<string, string[]> = {
  "can't": ["can", "not"],
  cannot: ["can", "not"],
  "won't": ["will", "not"],
  "shan't": ["shall", "not"],
  "let's": ["let", "us"],
};

type Token = {
  /** lower case, contractions split: "don't" → do, not */
  words: string[];
  /** starts with a capital letter, but is not the first word */
  capitalInside: boolean;
};

/** "don't" → do + not, "she's" / "Tom's" → the word before the 's. */
const splitContraction = (word: string) => {
  if (IRREGULAR_CONTRACTIONS[word]) return IRREGULAR_CONTRACTIONS[word];
  if (word.endsWith("n't")) return [word.slice(0, -3), "not"];
  return [word.replace(/'(m|re|s|ll|ve|d)?$/, "")];
};

const tokenize = (sentence: string): Token[] => {
  const tokens: Token[] = [];
  let start = true;
  for (const [part] of sentence
    .replaceAll("’", "'")
    .matchAll(/[\p{L}\p{N}]+(?:'\p{L}*)?|[.!?]/gu)) {
    if (/^[.!?]$/.test(part)) {
      start = true;
      continue;
    }
    if (!/^\p{N}/u.test(part))
      tokens.push({
        words: splitContraction(part.toLowerCase()),
        capitalInside: !start && /^\p{Lu}/u.test(part),
      });
    start = false;
  }
  return tokens;
};

/** Number of words as the learner sees them: "I don't know." = 3. */
export const sentenceLength = (sentence: string) =>
  sentence.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

/** A word of a lesson with its forms, everything in lower case. */
export type LessonWord = { english: string; forms: string[] };

const spellings = (word: LessonWord) =>
  [word.english, ...word.forms].flatMap((form) =>
    tokenize(form.toLowerCase()).flatMap((t) => t.words)
  );

/** What a lesson allows: all known words, and its own new words. */
export type LessonVocabulary = {
  known: { has: (word: string) => boolean };
  fresh: Set<string>;
};

/**
 * Known words per lesson: the words of all earlier lessons and its own.
 * `lessons` must be in course order (A1 first).
 */
export const lessonVocabularies = (
  lessons: { words: LessonWord[] }[]
): LessonVocabulary[] => {
  // word → number of the first lesson that teaches it
  const first = new Map(SMALL_WORDS.map((word) => [word, -1]));
  const fresh = lessons.map(
    (lesson) => new Set(lesson.words.flatMap(spellings))
  );
  fresh.forEach((words, i) => {
    for (const word of words) if (!first.has(word)) first.set(word, i);
  });
  return fresh.map((words, i) => ({
    known: { has: (word) => (first.get(word) ?? Infinity) <= i },
    fresh: words,
  }));
};

/** The same lesson with a phrase ("come from") as something new to learn. */
export const withPhrase = (
  { known, fresh }: LessonVocabulary,
  phrase: string
): LessonVocabulary => {
  const words = new Set(spellings({ english: phrase, forms: [] }));
  return {
    known: { has: (word) => words.has(word) || known.has(word) },
    fresh: new Set([...fresh, ...words]),
  };
};

/** All English words we know of, to tell names and verb forms apart. */
export type Lexicon = {
  /** every word and form, lower case */
  dictionary: Set<string>;
  /** words with an entry of their own ("morning", not "going") */
  headwords: Set<string>;
};

/**
 * Words of the sentence the learner does not know. Numbers and names are
 * fine. A name is a capitalised word inside the sentence that is not in the
 * dictionary ("Monday" is a word to learn, "Sara" is not).
 */
export const unknownWords = (
  sentence: string,
  known: LessonVocabulary["known"],
  dictionary: Set<string> = new Set()
) => [
  ...new Set(
    tokenize(sentence)
      .filter(
        ({ words, capitalInside }) =>
          !(capitalInside && words.every((w) => !dictionary.has(w)))
      )
      .flatMap(({ words }) => words)
      .filter((w) => !known.has(w) && !NUMBER_WORDS.has(w))
  ),
];

/** Share of the words in the sentence that are known, 0 to 1. */
export const coverage = (
  sentence: string,
  known: LessonVocabulary["known"],
  dictionary?: Set<string>
) => {
  const all = new Set(tokenize(sentence).flatMap(({ words }) => words));
  if (all.size === 0) return 0;
  const unknown = unknownWords(sentence, known, dictionary).length;
  return (all.size - unknown) / all.size;
};

/** Does the sentence practise one of the new words of the lesson? */
export const usesNewWord = (sentence: string, fresh: Set<string>) =>
  tokenize(sentence).some(({ words }) => words.some((w) => fresh.has(w)));

export type SentenceCheck = {
  unknown: string[];
  tooLong: boolean;
  noNewWord: boolean;
  /** uses grammar of a higher level */
  hardGrammar: boolean;
  ok: boolean;
};

export const checkSentence = (
  sentence: string,
  level: string,
  { known, fresh }: LessonVocabulary,
  { dictionary, headwords }: Lexicon
): SentenceCheck => {
  const unknown = unknownWords(sentence, known, dictionary);
  const tooLong =
    sentenceLength(sentence) > (MAX_SENTENCE_WORDS[level] ?? Infinity);
  const noNewWord = !usesNewWord(sentence, fresh);
  const hardGrammar =
    levelIndex(grammarLevel(sentence, headwords)) > levelIndex(level);
  return {
    unknown,
    tooLong,
    noNewWord,
    hardGrammar,
    ok: unknown.length === 0 && !tooLong && !noNewWord && !hardGrammar,
  };
};

const GAP_QUESTION = /^Fülle die Lücke: /;

/** The English sentence of an exercise (gap filled in), or null. */
export const practiceSentence = (
  row: Pick<ExerciseRow, "type" | "question" | "answer">
) => {
  if (row.type === "ORDER") return row.answer;
  if (row.type === "TRANSLATE")
    return /[A-Za-z]/.test(row.question) ? row.question : row.answer;
  if (row.type === "SELECT" && GAP_QUESTION.test(row.question))
    return row.question
      .replace(GAP_QUESTION, "")
      .replace(/\s*\(„.*$/, "") // hint: („big“, بزرگ)
      .replace("___", row.answer.split("|")[0]);
  return null;
};
