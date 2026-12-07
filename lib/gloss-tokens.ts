/**
 * Splits English text into words for the word hints. Shared by the server
 * (which looks the words up) and the client (which renders them).
 */
export const WORD = /[A-Za-z]+(?:['’][A-Za-z]+)*/g;

export type GlossEntry = {
  term: string;
  kind: string;
  ipa: string | null;
  audioUrl: string | null;
  partOfSpeech: string | null;
  meaningsFa: string[];
  meaningEn: string | null;
  synonyms: string[];
};

/** key (lower case word or phrase) → entries to show */
export type Glossary = Record<string, GlossEntry[]>;

export const normalizeWord = (word: string) =>
  word.toLowerCase().replace(/’/g, "'");

const CONTRACTIONS: Record<string, string[]> = {
  "n't": ["not"],
  "'m": ["am"],
  "'re": ["are"],
  "'ve": ["have"],
  "'ll": ["will"],
  "'d": ["would"],
  "'s": ["is"],
};
const SPECIAL: Record<string, string[]> = {
  "can't": ["can", "not"],
  "won't": ["will", "not"],
  "shan't": ["shall", "not"],
  "let's": ["let", "us"],
};

/** Words to look up for one written word, e.g. "I'm" → ["i", "am"]. */
export const lookupParts = (word: string): string[] => {
  const w = normalizeWord(word);
  if (SPECIAL[w]) return SPECIAL[w];
  for (const [ending, parts] of Object.entries(CONTRACTIONS))
    if (w.endsWith(ending) && w.length > ending.length)
      return [w.slice(0, -ending.length), ...parts];
  return [w];
};

/** All words and 2–4 word phrases of a text, lower case. */
export const glossKeys = (text: string) => {
  const words = [...text.matchAll(WORD)];
  const keys = new Set<string>();
  words.forEach((m, i) => {
    keys.add(normalizeWord(m[0]));
    let phrase = normalizeWord(m[0]);
    let end = m.index! + m[0].length;
    for (let n = 1; n < 4 && i + n < words.length; n++) {
      const next = words[i + n];
      if (!/^\s+$/.test(text.slice(end, next.index))) break;
      phrase += ` ${normalizeWord(next[0])}`;
      end = next.index! + next[0].length;
      keys.add(phrase);
    }
  });
  return [...keys];
};
