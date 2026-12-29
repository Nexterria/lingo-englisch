/**
 * Sentence pairs from Tatoeba (CC BY 2.0 FR): English sentences with their
 * Persian translation, used in the translation part of the lessons. Tatoeba can't be downloaded
 * automatically as a language pair, so download it once by hand:
 *
 *   tatoeba.org → Downloads → "Sentence pairs"
 *   Sentence language: English, Translation language: Persian (pes)
 *
 * and save the file as content/sources/tatoeba-eng-pes.tsv
 * (the .tsv inside the downloaded archive). Without the file this step is
 * skipped
 * and the lessons use AI sentences from the cache or patterns instead.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { levelIndex } from "./rows";

export const TATOEBA_FILE = path.join(
  process.cwd(),
  "content",
  "sources",
  "tatoeba-eng-pes.tsv"
);

const PERSIAN = /[؀-ۿ]/;
const LATIN = /[A-Za-z]/;
const MAX_PER_LEVEL = 3000;

export type SentencePair = {
  en: string;
  fa: string;
  level: string;
  source?: string;
  /** key in lib/sources.ts; empty: made from a pattern */
  origin?: "tatoeba" | "ai";
  /** Tatoeba sentence ids "en-id/fa-id", if the file has them */
  id?: string;
};

const words = (s: string) => s.split(/\s+/).filter(Boolean);
const tokens = (s: string) =>
  [...s.toLowerCase().matchAll(/[a-z]+(?:'[a-z]+)?/g)].map((m) => m[0]);

/** Reads the TSV no matter if it has 2 (en, fa) or 4 (id, en, id, fa) columns. */
const readPairs = (file: string) => {
  const pairs: { en: string; fa: string; id?: string }[] = [];
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const cols = line.split("\t").map((c) => c.trim());
    const en = cols.find((c) => LATIN.test(c) && !PERSIAN.test(c));
    const fa = cols.find((c) => PERSIAN.test(c));
    // 4 columns: id, English, id, Persian
    const ids = cols.filter((c) => /^\d+$/.test(c));
    if (en && fa)
      pairs.push({ en, fa, id: ids.length === 2 ? ids.join("/") : undefined });
  }
  return pairs;
};

/**
 * Sentence pairs with their level (= level of the hardest known word), or
 * an empty list if the file is missing.
 * @param levelOf CEFR level of a word (or its base form), if known
 */
export const loadSentencePairs = (
  maxLevel: string,
  levelOf: (word: string) => string | undefined
): SentencePair[] => {
  if (!existsSync(TATOEBA_FILE)) return [];

  const seen = new Set<string>();
  const count = new Map<string, number>();
  const result: SentencePair[] = [];

  for (const { en, fa, id } of readPairs(TATOEBA_FILE)) {
    const enWords = words(en);
    const faWords = words(fa);
    if (enWords.length < 3 || enWords.length > 14) continue;
    if (faWords.length < 2 || faWords.length > 20) continue;
    const key = en.toLowerCase();
    if (seen.has(key)) continue;

    let level = "A1";
    let unknown = 0;
    // Names (capitalised, not at the start) don't count: "Tom", "Mary"
    const names = new Set(
      enWords
        .slice(1)
        .filter((w) => /^[A-Z][a-z]/.test(w))
        .map((w) => w.toLowerCase().replace(/[^a-z']/g, ""))
    );
    for (const w of tokens(en)) {
      if (names.has(w)) continue;
      const l = levelOf(w);
      if (!l) unknown++;
      else if (levelIndex(l) > levelIndex(level)) level = l;
    }
    if (unknown > 1 || levelIndex(level) > levelIndex(maxLevel)) continue;
    if ((count.get(level) ?? 0) >= MAX_PER_LEVEL) continue;
    count.set(level, (count.get(level) ?? 0) + 1);
    seen.add(key);
    result.push({
      en,
      fa,
      level,
      source: "Tatoeba, CC BY 2.0 FR",
      origin: "tatoeba",
      id: id ? `tatoeba:${id}` : undefined,
    });
  }
  return result;
};
