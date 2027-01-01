import content from "@/content/practice/situations.json";
import { CEFR_LEVELS } from "@/lib/grammar-content";
import { sameSentence } from "@/lib/practice/diff";

type Text = { de: string; fa: string };
export type Branch = { keys: string[]; next: string; say: string[] };
export type SituationStep = {
  en: string;
  fa: string;
  end?: boolean;
  task?: Text;
  polite?: boolean;
  branches?: Branch[];
  wrong?: string[];
};
export type Situation = {
  id: string;
  level: string;
  emoji: string;
  scene: string;
  person: string;
  title: Text;
  intro: Text;
  goal: Text;
  words: string[];
  steps: Record<string, SituationStep>;
};

export const SITUATIONS = content.situations as unknown as Situation[];
export const situationById = (id: string) =>
  SITUATIONS.find((s) => s.id === id);

/** Open: up to the learner's level, or when all easier ones are done. */
export const situationOpen = (
  situation: Situation,
  level: string,
  done: ReadonlySet<string>
) => {
  const rank = (l: string) => (CEFR_LEVELS as readonly string[]).indexOf(l);
  return (
    rank(situation.level) <= rank(level) ||
    SITUATIONS.filter((s) => rank(s.level) < rank(situation.level)).every((s) =>
      done.has(s.id)
    )
  );
};

const wordsOf = (text: string) =>
  text
    .toLowerCase()
    .replaceAll("’", "'")
    .replace(/\bcan't\b/g, "can not")
    .replace(/\bcannot\b/g, "can not")
    .replace(/\bwon't\b/g, "will not")
    .replace(/n't\b/g, " not")
    .replace(/'m\b/g, " am")
    .replace(/'re\b/g, " are")
    .replace(/'ll\b/g, " will")
    .replace(/'ve\b/g, " have")
    .replace(/'d\b/g, " would")
    .replace(/'s\b/g, " is")
    .replace(/[^a-z0-9 ]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);

/** One wrong, missing, extra or swapped letter in a longer word. */
export const nearlySame = (a: string, b: string) => {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1)
    return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const rest = (s: string, n: number) => s.slice(i + n);
  return (
    rest(a, 1) === rest(b, 1) ||
    rest(a, 1) === rest(b, 0) ||
    rest(a, 0) === rest(b, 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && rest(a, 2) === rest(b, 2))
  );
};

const contains = (said: string[], key: string) => {
  const wanted = wordsOf(key);
  return said.some((_, start) =>
    wanted.every(
      (word, i) => said[start + i] && nearlySame(said[start + i], word)
    )
  );
};

const POLITE = /\b(please|could|would|can i|can you|excuse me|thank)/i;

/**
 * Checks a free answer without AI: does it contain one of the expected
 * expressions of a branch? This tells if the other person would understand,
 * not if every detail is right. null: not sure, then the page offers choices.
 */
export const understand = (step: SituationStep, answer: string) => {
  // "Where is the coffee?" has the right word but orders nothing
  if (step.wrong?.some((wrong) => sameSentence(wrong, answer))) return null;
  const said = wordsOf(answer);
  const negative = said.includes("not") || said[0] === "no";
  for (const branch of step.branches ?? []) {
    const keys = branch.keys.flatMap((k) => k.split("/"));
    // "It is not good" is no yes
    if (negative && keys.includes("yes")) continue;
    if (!keys.some((key) => contains(said, key))) continue;
    return { branch, impolite: !!step.polite && !POLITE.test(answer) };
  }
  return null;
};
